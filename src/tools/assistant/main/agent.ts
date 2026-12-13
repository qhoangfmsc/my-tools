import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { CancelledError, claudeEnv } from '../../../core/main/ai/claude'
import type { Command, Usage } from '../shared/types'

export interface AgentConfig {
  binary: string
  cwd: string
  model: string
  /** Built-in tools (`--tools`); empty for none. Ignored in code mode, which has `CODE_TOOLS`. */
  tools: string[]
  /**
   * Code mode: Claude works on Our World's own source (`cwd` is the project) like Claude Code in a terminal: every built-in tool
   * including the shell, and the user's Claude Code setup (plugins, hooks, MCP servers, memory) with the project's CLAUDE.md,
   * skills and settings, as in their terminal. Every tool use still asks the user unless allowed.
   */
  code: boolean
  /** Code mode in Auto (`Settings.fullAccess`): the CLI's auto permission mode. */
  full?: boolean
  /** Extra folders the file tools may reach besides `cwd`. */
  dirs: string[]
  /** JSON file of MCP servers, or null. */
  mcpFile: string | null
  systemPrompt: string
}

/** What a turn reports while Claude works. */
export interface TurnHooks {
  /** A piece of reply text; `fresh` starts a new paragraph block (after a tool call). */
  text(delta: string, fresh: boolean): void
  /** A piece of Claude's reasoning; `fresh` starts a new thinking block. */
  thinking(delta: string, fresh: boolean): void
  /** A line from the CLI itself (context compacted, a command's output). */
  notice(text: string): void
  toolStart(id: string, name: string, input: Record<string, unknown>): void
  toolEnd(id: string, ok: boolean, output: string): void
  /** Claude wants to use a tool that is not pre-approved: resolve true to let it, or a changed input (answers to its questions). */
  ask(toolUseId: string, tool: string, input: Record<string, unknown>): Promise<boolean | Record<string, unknown>>
}

/** Without any output for this long (and not waiting on the user), the turn is given up. */
const SILENT_MS = 10 * 60_000
const OUTPUT_LIMIT = 2000

/** Tools every chat has besides the chosen ones: asking the user to choose, and a to-do list for longer work. */
const CHAT_TOOLS = ['AskUserQuestion', 'TaskCreate', 'TaskUpdate', 'TaskList', 'TaskGet']

/**
 * Code mode's tools: Claude Code's default set plus file search and the to-do list (`--tools default` leaves the task tools out
 * in print mode). Names this CLI does not know are skipped by it.
 */
const CODE_TOOLS = [
  'Task', 'AskUserQuestion', 'Bash', 'Read', 'Edit', 'Write', 'NotebookEdit', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'Skill', 'ToolSearch',
  'EnterPlanMode', 'ExitPlanMode', 'Monitor', 'TaskStop', ...CHAT_TOOLS.slice(1)
]

/**
 * Arguments for `claude -p`. A plain chat gets only the chosen built-in tools, no shell (`--restricted` also keeps the file tools
 * inside the working folders) and none of the user's own settings; code mode gets the full tool set plus the project's own settings.
 * Neither loads the user's own plugins or MCP servers (only those given here), and every permission question comes to us over
 * stdio (`--permission-prompt-tool stdio`) so the user answers it in the app.
 */
export function agentArgs(config: AgentConfig, resume: string | null, newId: string): string[] {
  return [
    '-p',
    '--input-format', 'stream-json',
    '--output-format', 'stream-json',
    '--verbose',
    '--include-partial-messages',
    ...(!config.code
      ? ['--tools', [...config.tools, ...CHAT_TOOLS].join(','), '--restricted', '--setting-sources', '']
      // Manual is named outright, so a default mode in the user's own settings cannot skip the questions.
      : ['--tools', CODE_TOOLS.join(','), '--setting-sources', 'user,project,local', '--permission-mode', config.full ? 'auto' : 'default']),
    '--permission-prompt-tool', 'stdio',
    // Code mode keeps the user's own MCP servers; a plain chat only the ones set in the app.
    ...(config.code ? [] : ['--strict-mcp-config']),
    // Safe mode also switches off MCP servers given on the command line (and the project's CLAUDE.md and skills), so only a plain chat without MCP uses it.
    ...(config.mcpFile ? ['--mcp-config', config.mcpFile] : config.code ? [] : ['--safe-mode']),
    ...config.dirs.flatMap((dir) => ['--add-dir', dir]),
    '--append-system-prompt', config.systemPrompt,
    '--model', config.model,
    ...(resume ? ['--resume', resume] : ['--session-id', newId])
  ]
}

type Content = string | { type?: string; text?: string }[]

interface TokenCounts {
  input_tokens?: number
  output_tokens?: number
  cache_creation_input_tokens?: number
  cache_read_input_tokens?: number
}

/** One JSON line printed by the Claude CLI. External data, so every field may be missing. */
interface CliLine {
  type?: string
  subtype?: string
  is_error?: boolean
  result?: string
  errors?: string[]
  total_cost_usd?: number
  usage?: TokenCounts
  modelUsage?: Record<string, { contextWindow?: number }>
  compact_metadata?: { trigger?: string; pre_tokens?: number; post_tokens?: number }
  local_command_run?: { command?: string }
  response?: { subtype?: string; request_id?: string; response?: { commands?: { name?: string; description?: string; argumentHint?: string }[] } }
  session_id?: string
  parent_tool_use_id?: string | null
  request_id?: string
  request?: { subtype?: string; tool_name?: string; input?: Record<string, unknown>; tool_use_id?: string }
  message?: {
    model?: string
    usage?: TokenCounts
    content?: Content | { type?: string; id?: string; name?: string; input?: Record<string, unknown>; tool_use_id?: string; is_error?: boolean; content?: Content }[]
  }
  event?: { type?: string; content_block?: { type?: string }; delta?: { type?: string; text?: string; thinking?: string } }
}

const textOf = (content: Content | undefined): string =>
  typeof content === 'string' ? content : (content ?? []).map((c) => c.text ?? '').join('\n')

export interface TurnResult {
  sessionId: string
  model: string | null
  usage: Usage | null
}

const tokens = (u: TokenCounts | undefined) =>
  (u?.input_tokens ?? 0) + (u?.cache_creation_input_tokens ?? 0) + (u?.cache_read_input_tokens ?? 0) + (u?.output_tokens ?? 0)

/** `<local-command-stdout>Compacted </local-command-stdout>` → `Compacted`. */
const commandOutput = (text: string) => text.replace(/<\/?local-command-(stdout|stderr)>/g, '').trim()

const k = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(n))

interface Turn {
  hooks: TurnHooks
  resolve: (result: TurnResult) => void
  reject: (error: Error) => void
  model: string | null
  /** Tokens in the conversation after the latest main-thread message. */
  context: number
  /** Something was shown for this turn (text, thinking, a notice or a tool). */
  said: boolean
  fresh: boolean
  /** Permission questions still open. */
  asking: number
  timer: NodeJS.Timeout | undefined
}

/** One running `claude -p` process for one chat; later turns reuse it so Claude does not restart. */
export class AgentSession {
  readonly key: string
  sessionId: string
  lastUsed = Date.now()
  private readonly child: ChildProcessWithoutNullStreams
  private turn: Turn | null = null
  private dead: Error | null = null
  private stderr = ''
  /** The CLI reports cost summed over the whole process; this is the sum at the end of the previous turn. */
  private spent = 0
  private commandList: ((commands: Command[]) => void)[] = []
  private initId = randomUUID()

  constructor(config: AgentConfig, resume: string | null) {
    this.key = JSON.stringify(config)
    const newId = randomUUID()
    this.sessionId = resume ?? newId
    this.child = spawn(config.binary, agentArgs(config, resume, newId), { cwd: config.cwd, env: claudeEnv(process.env) })
    let buffer = ''
    this.child.stdout.setEncoding('utf8')
    this.child.stdout.on('data', (chunk: string) => {
      buffer += chunk
      let end: number
      while ((end = buffer.indexOf('\n')) >= 0) {
        this.line(buffer.slice(0, end))
        buffer = buffer.slice(end + 1)
      }
    })
    this.child.stderr.on('data', (d) => (this.stderr = (this.stderr + d).slice(-1000)))
    this.child.stdin.on('error', () => {})
    const fail = (error: Error) => {
      this.dead ??= error
      for (const resolve of this.commandList.splice(0)) resolve([])
      this.finish()?.reject(error)
    }
    this.child.on('error', fail)
    this.child.on('close', (code) => fail(new Error(this.stderr.trim() || `Claude CLI thoát (mã ${code})`)))
    this.write({ type: 'control_request', request_id: this.initId, request: { subtype: 'initialize' } })
  }

  /** The slash commands this CLI offers (built-ins, skills, custom commands), from its answer to `initialize`. */
  commands(): Promise<Command[]> {
    return new Promise((resolve) => {
      if (this.dead) return resolve([])
      this.commandList.push(resolve)
    })
  }

  get alive(): boolean {
    return !this.dead
  }

  get busy(): boolean {
    return this.turn !== null
  }

  /** Sends one user message; resolves when Claude has finished the whole reply (tool calls included). */
  send(content: unknown, hooks: TurnHooks): Promise<TurnResult> {
    if (this.dead) return Promise.reject(this.dead)
    if (this.turn) return Promise.reject(new Error('Claude đang trả lời tin trước, đợi xong rồi gửi tiếp'))
    this.lastUsed = Date.now()
    return new Promise((resolve, reject) => {
      const turn: Turn = { resolve, reject, model: null, context: 0, said: false, fresh: true, asking: 0, timer: undefined, hooks: {
        ...hooks,
        text: (delta, fresh) => ((turn.said = true), hooks.text(delta, fresh)),
        thinking: (delta, fresh) => ((turn.said = true), hooks.thinking(delta, fresh)),
        notice: (text) => ((turn.said = true), hooks.notice(text)),
        toolStart: (id, name, input) => ((turn.said = true), hooks.toolStart(id, name, input))
      } }
      this.turn = turn
      this.touch()
      this.write({ type: 'user', message: { role: 'user', content } })
    })
  }

  /** Stops the process; a turn in progress ends as cancelled. */
  kill(): void {
    this.dead ??= new CancelledError()
    this.finish()?.reject(new CancelledError())
    this.child.kill()
  }

  private write(message: unknown) {
    if (!this.child.stdin.destroyed) this.child.stdin.write(JSON.stringify(message) + '\n')
  }

  private finish(): Turn | null {
    const turn = this.turn
    clearTimeout(turn?.timer)
    this.turn = null
    this.lastUsed = Date.now()
    return turn
  }

  /** Restarts the silence timer, which is paused while the user is answering a permission question. */
  private touch() {
    const turn = this.turn
    if (!turn) return
    clearTimeout(turn.timer)
    if (turn.asking > 0) return
    turn.timer = setTimeout(() => {
      this.finish()?.reject(new Error('Claude im lặng quá lâu, đã dừng'))
      this.kill()
    }, SILENT_MS)
  }

  private line(raw: string) {
    let line: CliLine
    try {
      line = JSON.parse(raw) as CliLine
    } catch {
      return
    }
    if (line.type === 'control_request') return this.control(line)
    if (line.type === 'control_response' && line.response?.request_id === this.initId) {
      const found = (line.response.response?.commands ?? []).flatMap((c) =>
        c.name ? [{ name: c.name, description: c.description ?? '', hint: c.argumentHint ?? '' }] : [])
      for (const resolve of this.commandList.splice(0)) resolve(found)
      return
    }
    const turn = this.turn
    // Work of sub-agents is not shown; only the main conversation is.
    if (!turn || line.parent_tool_use_id) return
    this.touch()
    if (line.type === 'stream_event') {
      const event = line.event
      if (event?.type === 'content_block_start') turn.fresh = true
      if (event?.type === 'content_block_delta' && event.delta?.type === 'text_delta' && event.delta.text) {
        turn.hooks.text(event.delta.text, turn.fresh)
        turn.fresh = false
      }
      if (event?.type === 'content_block_delta' && event.delta?.type === 'thinking_delta' && event.delta.thinking) {
        turn.hooks.thinking(event.delta.thinking, turn.fresh)
        turn.fresh = false
      }
    } else if (line.type === 'assistant') {
      const blocks = Array.isArray(line.message?.content) ? line.message.content : []
      // A built-in command's answer (`/cost`) comes as a whole message from no model, never streamed.
      if (line.message?.model === '<synthetic>') {
        for (const block of blocks) if (block.type === 'text' && 'text' in block && block.text) turn.hooks.notice(block.text)
        return
      }
      turn.model = line.message?.model ?? turn.model
      if (line.message?.usage) turn.context = tokens(line.message.usage)
      for (const block of blocks) {
        if (!('id' in block) || block.type !== 'tool_use' || !block.id) continue
        turn.hooks.toolStart(block.id, block.name ?? '', block.input ?? {})
        turn.fresh = true
      }
    } else if (line.type === 'system' && line.subtype === 'compact_boundary') {
      const meta = line.compact_metadata
      turn.hooks.notice(`Đã thu gọn ngữ cảnh${meta?.pre_tokens ? ` (${k(meta.pre_tokens)} → ${k(meta.post_tokens ?? 0)} token)` : ''}`)
      turn.context = meta?.post_tokens ?? turn.context
    } else if (line.type === 'user' && line.local_command_run) {
      // Output of a built-in command run from the chat; /compact already said its part above.
      const text = commandOutput(typeof line.message?.content === 'string' ? line.message.content : textOf(line.message?.content))
      if (text && line.local_command_run.command !== 'compact') turn.hooks.notice(text)
    } else if (line.type === 'user') {
      const blocks = Array.isArray(line.message?.content) ? line.message.content : []
      for (const block of blocks) {
        if (!('tool_use_id' in block) || block.type !== 'tool_result' || !block.tool_use_id) continue
        turn.hooks.toolEnd(block.tool_use_id, !block.is_error, textOf(block.content).slice(0, OUTPUT_LIMIT))
      }
    } else if (line.type === 'result') {
      this.sessionId = line.session_id ?? this.sessionId
      const done = this.finish()!
      if (line.is_error || line.subtype !== 'success') {
        const detail = line.result || line.errors?.join('; ') || this.stderr || line.subtype
        done.reject(new Error(`Claude: ${detail}`))
      } else {
        // A command with nothing else to say ("Not enough messages to compact.") answers only in the result line.
        if (!done.said && line.result?.trim()) done.hooks.notice(line.result.trim())
        const total = line.total_cost_usd ?? this.spent
        const window = (done.model && line.modelUsage?.[done.model]?.contextWindow) || 200_000
        const usage = tokens(line.usage) || done.context
          ? { cost: Math.max(0, total - this.spent), output: line.usage?.output_tokens ?? 0, context: done.context, window }
          : null
        this.spent = total
        done.resolve({ sessionId: this.sessionId, model: done.model, usage })
      }
    }
  }

  /** The CLI asks us something: permission to use a tool, or a request we do not support. */
  private control(line: CliLine) {
    const id = line.request_id
    const request = line.request
    if (!id) return
    if (request?.subtype !== 'can_use_tool' || !this.turn) {
      return this.write({ type: 'control_response', response: { subtype: 'error', request_id: id, error: 'Not supported by this host' } })
    }
    const turn = this.turn
    const input = request.input ?? {}
    turn.asking++
    this.touch()
    const reply = (allowed: boolean | Record<string, unknown>) => {
      turn.asking--
      this.touch()
      this.write({
        type: 'control_response',
        response: {
          subtype: 'success',
          request_id: id,
          response: allowed
            ? { behavior: 'allow', updatedInput: allowed === true ? input : allowed }
            : { behavior: 'deny', message: 'The user declined this action.' }
        }
      })
    }
    turn.hooks.ask(request.tool_use_id ?? id, request.tool_name ?? '', input).then(reply, () => reply(false))
  }
}
