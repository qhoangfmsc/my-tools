import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { CLAUDE_MISSING } from '../../shared/claude-recovery'
import { withClaudeRecovery } from './recovery'

export interface AIRequest {
  appSessionId: string
  claudeSessionId: string | null
  prompt: string
  /** Overrides the default model for this request. */
  model?: string
  /** Image sent along with the prompt (base64). */
  images?: { mediaType: 'image/jpeg' | 'image/png'; data: string }[]
  onDelta: (text: string) => void
}

export interface AIResponse {
  text: string
  /** The real model name the CLI used. */
  model: string | null
  claudeSessionId: string
  /** Token counts for this turn only; `input` includes cache reads and writes. */
  usage: { input: number; output: number }
  /** Percentage of the 5-hour session the server reported when it received this turn (not counting itself); a fresh number, not cached. */
  sessionPercent: number | null
}

export interface AIProvider {
  warm(appSessionId: string, claudeSessionId: string | null, model?: string): void
  send(request: AIRequest): Promise<AIResponse>
  cancel(): void
  dispose(): void
}

export interface ClaudeConfig {
  binary: string | null
  model: string
  cwd: string
  timeoutMs?: number
  systemPrompt: string
  /** false: do not persist the conversation to disk (used for auxiliary translation). */
  persist?: boolean
}

export class CancelledError extends Error {
  constructor() {
    super('Đã hủy yêu cầu')
  }
}

export function claudeEnv(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env = { ...source }
  for (const key of Object.keys(env)) {
    // Drops the parent Claude Code session's variables and the API key so the logged-in account is always used.
    if ((/^CLAUDE/.test(key) && key !== 'CLAUDE_CONFIG_DIR') || key === 'ANTHROPIC_API_KEY') delete env[key]
  }
  return env
}

export function claudeArgs(
  model: string, resume: string | null, newId: string, systemPrompt: string, persist = true
): string[] {
  return [
    '-p',
    '--input-format', 'stream-json',
    '--output-format', 'stream-json',
    '--verbose',
    '--include-partial-messages',
    // Locks down permissions: no tools, no MCP, no user plugins/hooks/CLAUDE.md.
    '--tools', '',
    '--strict-mcp-config',
    '--setting-sources', '',
    '--disable-slash-commands',
    '--safe-mode',
    '--system-prompt', systemPrompt,
    ...(persist ? [] : ['--no-session-persistence']),
    '--model', model,
    ...(resume ? ['--resume', resume] : ['--session-id', newId])
  ]
}

/** One JSON line printed by the Claude CLI (stream-json). External data, so every field may be missing. */
interface CliEvent {
  type?: string
  subtype?: string
  is_error?: boolean
  result?: string
  errors?: string[]
  session_id?: string
  message?: { model?: string }
  event?: { delta?: { type?: string; text?: string } }
  rate_limit_info?: { unifiedWindows?: { five_hour?: { utilization?: unknown } } }
  usage?: { input_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number; output_tokens?: number }
}

interface Turn {
  onDelta: (text: string) => void
  resolve: (r: AIResponse) => void
  reject: (e: Error) => void
  streamed: string
  model: string | null
  sessionPercent: number | null
}

interface Live {
  key: string
  child: ChildProcessWithoutNullStreams
  sessionId: string
  resumed: boolean
  turn: Turn | null
  stderr: string
  dead: Error | null
}

/**
 * Keeps one `claude -p` process alive for the session in use, so later turns
 * do not have to restart the CLI. Callers must send requests one at a time.
 */
export class ClaudeProvider implements AIProvider {
  private live: Live | null = null
  /** Requests waiting for the user to fix the CLI; cancelling stops them. */
  private readonly waiting = new Set<AbortController>()

  constructor(private readonly config: () => ClaudeConfig) {}

  warm(appSessionId: string, claudeSessionId: string | null, model?: string): void {
    if (this.live?.turn) return
    try {
      this.ensure(appSessionId, claudeSessionId, model)
    } catch {
      // the error will be reported on the real send
    }
  }

  /** Fixes by itself what it can: a missing or signed-out CLI waits for the user's button, then the request runs again. */
  async send(request: AIRequest): Promise<AIResponse> {
    const waiting = new AbortController()
    this.waiting.add(waiting)
    try {
      return await withClaudeRecovery(async () => {
        try {
          return await this.attempt(request, request.claudeSessionId)
        } catch (error) {
          if (request.claudeSessionId && /No conversation found/i.test((error as Error).message)) {
            this.dispose()
            return this.attempt(request, null)
          }
          throw error
        }
      }, waiting.signal)
    } finally {
      this.waiting.delete(waiting)
    }
  }

  private ensure(appSessionId: string, claudeSessionId: string | null, override?: string): Live {
    const config = this.config()
    const { binary, cwd, systemPrompt, persist } = config
    const model = override ?? config.model
    if (!binary) throw new Error(CLAUDE_MISSING)
    const key = `${appSessionId}|${model}`
    const live = this.live
    if (live && !live.dead && live.key === key && (!claudeSessionId || live.sessionId === claudeSessionId)) return live
    this.dispose()
    const newId = randomUUID()
    const child = spawn(binary, claudeArgs(model, claudeSessionId, newId, systemPrompt, persist), { cwd, env: claudeEnv(process.env) })
    const next: Live = {
      key, child, sessionId: claudeSessionId ?? newId, resumed: !!claudeSessionId,
      turn: null, stderr: '', dead: null
    }
    let buffer = ''
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      buffer += chunk
      let end: number
      while ((end = buffer.indexOf('\n')) >= 0) {
        this.line(next, buffer.slice(0, end))
        buffer = buffer.slice(end + 1)
      }
    })
    child.stderr.on('data', (d) => (next.stderr = (next.stderr + d).slice(-1000)))
    child.stdin.on('error', () => {})
    const fail = (error: Error) => {
      next.dead = error
      next.turn?.reject(error)
      next.turn = null
    }
    child.on('error', fail)
    child.on('close', (code) => fail(new Error(next.stderr.trim() || `Claude CLI thoát (mã ${code})`)))
    this.live = next
    return next
  }

  private line(live: Live, line: string) {
    let event: CliEvent
    try {
      event = JSON.parse(line) as CliEvent
    } catch {
      return
    }
    const turn = live.turn
    if (!turn) return
    const delta = event.type === 'stream_event' && event.event?.delta?.type === 'text_delta' ? (event.event.delta.text ?? '') : null
    if (delta !== null) {
      turn.streamed += delta
      turn.onDelta(delta)
    } else if (event.type === 'rate_limit_event') {
      const used = event.rate_limit_info?.unifiedWindows?.five_hour?.utilization
      if (typeof used === 'number') turn.sessionPercent = Math.round(used * 100)
    } else if (event.type === 'assistant') {
      turn.model = event.message?.model ?? turn.model
    } else if (event.type === 'result') {
      live.turn = null
      if (event.is_error || event.subtype !== 'success') {
        const detail = event.result || event.errors?.join('; ') || live.stderr || event.subtype
        live.dead = new Error(detail)
        live.child.kill()
        turn.reject(new Error(`Claude: ${detail}`))
      } else {
        live.sessionId = event.session_id ?? live.sessionId
        const used = event.usage ?? {}
        const input = (used.input_tokens ?? 0) + (used.cache_creation_input_tokens ?? 0) + (used.cache_read_input_tokens ?? 0)
        turn.resolve({ text: event.result || turn.streamed, model: turn.model, claudeSessionId: live.sessionId, usage: { input, output: used.output_tokens ?? 0 }, sessionPercent: turn.sessionPercent })
      }
    }
  }

  private attempt(request: AIRequest, resume: string | null): Promise<AIResponse> {
    const live = this.ensure(request.appSessionId, resume, request.model)
    if (live.dead) return Promise.reject(live.dead)
    if (live.turn) return Promise.reject(new Error('Claude đang xử lý yêu cầu trước, đợi xong rồi thử lại'))
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Claude phản hồi quá lâu, hãy thử lại'))
        this.dispose()
      }, this.config().timeoutMs ?? 120_000)
      live.turn = {
        streamed: '',
        model: null,
        sessionPercent: null,
        onDelta: request.onDelta,
        resolve: (r) => (clearTimeout(timer), resolve(r)),
        reject: (e) => (clearTimeout(timer), reject(e))
      }
      const content = request.images?.length
        ? [...request.images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.mediaType, data: i.data } })), { type: 'text', text: request.prompt }]
        : request.prompt
      live.child.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content } }) + '\n')
    })
  }

  cancel(): void {
    for (const waiting of this.waiting) waiting.abort(new CancelledError())
    const turn = this.live?.turn
    if (!turn) return
    this.live!.turn = null
    turn.reject(new CancelledError())
    this.dispose()
  }

  dispose(): void {
    const live = this.live
    this.live = null
    if (!live) return
    live.turn?.reject(new CancelledError())
    live.turn = null
    live.child.kill()
  }
}
