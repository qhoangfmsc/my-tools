import { randomUUID } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { CancelledError } from '../../../core/main/ai/claude'
import { withClaudeRecovery } from '../../../core/main/ai/recovery'
import { changeOf } from '../shared/diff'
import { INTERRUPTED, promptOf, retryPrompt } from '../shared/retry'
import { folderOf, preAllowed, previewOf, titleFrom, toolLabel, toolTarget } from '../shared/rules'
import type { Answer, AnswerExtra, AssistantEvent, Block, Command, Draft, Message, Permission, Question, Settings } from '../shared/types'
import { AgentSession, type AgentConfig } from './agent'
import type { PictureStore } from './pictures'
import { chats, messages } from './repository'

/** Chats keep their Claude process this long after the last reply, then it is closed (it resumes from disk next time). */
const IDLE_MS = 15 * 60_000
/** At most this many Claude processes stay open at once. */
const MAX_LIVE = 3
/** Streaming text is sent to the UI at most this often. */
const FLUSH_MS = 80

interface Asked {
  permission: Permission
  input: Record<string, unknown>
  resolve: (allowed: boolean | Record<string, unknown>) => void
}

/** Files larger than this are not read to place an edit in them. */
const FILE_LIMIT = 2_000_000

/** The file as it is now, to number an edit's lines; null when missing, too big or unreadable. */
function current(path: unknown): string | null {
  if (typeof path !== 'string' || !path) return null
  try {
    return statSync(path).size <= FILE_LIMIT ? readFileSync(path, 'utf8') : null
  } catch {
    return null
  }
}

/** Claude's questions (AskUserQuestion input), checked, since they come from the model. */
function questionsOf(input: Record<string, unknown>): Question[] {
  const list = Array.isArray(input.questions) ? (input.questions as Record<string, unknown>[]) : []
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  return list.slice(0, 4).map((q) => ({
    question: str(q?.question),
    header: str(q?.header),
    multiSelect: q?.multiSelect === true,
    options: (Array.isArray(q?.options) ? (q.options as Record<string, unknown>[]) : []).slice(0, 6).map((o) => ({ label: str(o?.label), description: str(o?.description) }))
  })).filter((q) => q.question && q.options.length)
}

/** What a task tool did to the to-do list, from its input. */
function taskOf(name: string, input: Record<string, unknown>) {
  if (name !== 'TaskCreate' && name !== 'TaskUpdate') return undefined
  const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : undefined)
  return { id: str(input.taskId), subject: str(input.subject), status: str(input.status) }
}

/** What the chats tell the list of replies waiting to run again. */
export interface Waiting {
  /** The chat moved on (a new message, Stop): nothing of it is left to run. */
  drop(chatId: string): void
  /** A reply ended; `again` when it will be tried once more, `gave-up` when it will not be any longer. */
  settled(chatId: string, reply: Message): Promise<'again' | 'gave-up' | null>
}

/** The pictures of a message in the form the CLI takes, followed by its text. */
const contentOf = (pictures: { mediaType: string; data: string }[], prompt: string) => pictures.length
  ? [...pictures.map((p) => ({ type: 'image', source: { type: 'base64', media_type: p.mediaType, data: p.data } })), { type: 'text', text: prompt || 'See the picture.' }]
  : prompt

/** Runs the chats: one Claude process per chat in use, permission questions answered by the user, replies saved as they stream. */
export class ChatService {
  private live = new Map<string, AgentSession>()
  private asked = new Map<string, Asked>()
  private running = new Set<string>()
  /** Chats whose message waits for the user to fix the CLI; stopping the chat ends the wait. */
  private waiting = new Map<string, AbortController>()
  private sweeper: NodeJS.Timeout
  /** The app is closing: replies being written are interrupted, not stopped by the user. */
  private quitting = false

  constructor(
    /** Everything the Claude process needs for this model and these extra folders; throws when the CLI is not installed. */
    private readonly config: (model: string, dirs: string[], focus: string) => AgentConfig,
    private readonly settings: () => Settings,
    private readonly emit: (event: AssistantEvent) => void,
    /** Tells the user (in-app card, and on the device when the app is not in front) that a reply finished or Claude is waiting. */
    private readonly notify: (title: string, body: string, chatId: string) => void,
    private readonly pictures: PictureStore,
    private readonly waitingRuns: Waiting
  ) {
    this.sweeper = setInterval(() => this.sweep(), 60_000)
  }

  pending() {
    return { permissions: [...this.asked.values()].map((a) => a.permission), busy: [...this.running] }
  }

  async send(chatId: string, draft: Draft): Promise<void> {
    if (this.running.has(chatId)) throw new Error('Claude đang trả lời, đợi xong hoặc bấm dừng')
    const text = draft.text.trim()
    if (!text && !draft.pictures.length && !draft.files.length) return
    const { chat, claudeSessionId, folders } = await chats.get(chatId)
    if (chat.remote) throw new Error('Cuộc này đang điều khiển từ xa. Dừng điều khiển từ xa để chat tiếp trong app.')
    const first = (await messages.count(chatId)) === 0

    this.waitingRuns.drop(chatId)
    const kept = await Promise.all(draft.pictures.map(async (p) => ({ type: 'image' as const, thumb: p.thumb, file: await this.pictures.save(chatId, p) })))
    const blocks: Block[] = [
      ...kept,
      ...draft.files.map((path) => ({ type: 'file' as const, path })),
      ...(text ? [{ type: 'text' as const, text }] : [])
    ]
    this.emit({ type: 'message', message: await messages.create(chatId, 'user', blocks, 'done', null) })
    const reply = await messages.create(chatId, 'assistant', [], 'streaming', chat.model)
    this.emit({ type: 'message', message: reply })
    const dirs = [...new Set([...folders, ...draft.files.map(folderOf)])]
    await chats.update(chatId, {
      folders: dirs,
      preview: previewOf(blocks),
      ...(first && { title: titleFrom(text, draft.files) })
    })
    this.emit({ type: 'chats' })

    const content = contentOf(draft.pictures, promptOf(draft.files, text))
    this.setBusy(chatId, true)
    void this.run(chatId, chat.model, chat.focus, dirs, claudeSessionId, content, reply)
  }

  /** Runs the chat's failed last reply again, in place. False when there is none to run any more. */
  async resume(chatId: string): Promise<boolean> {
    if (this.running.has(chatId)) return true
    const { chat, claudeSessionId, folders } = await chats.get(chatId)
    const history = await messages.list(chatId)
    const asked = history.at(-2)
    const reply = history.at(-1)
    if (chat.remote || asked?.role !== 'user' || reply?.role !== 'assistant' || reply.status !== 'error') return false

    const pictures = await Promise.all(asked.blocks.filter((b) => b.type === 'image').map(async (b) => {
      const small = { mediaType: 'image/jpeg', data: b.thumb.slice(b.thumb.indexOf(',') + 1) }
      return b.file ? this.pictures.read(chatId, b.file).catch(() => small) : small
    }))
    const files = asked.blocks.filter((b) => b.type === 'file').map((b) => b.path)
    const text = asked.blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n')
    // With tools already used, what was written stays and Claude is told not to do it twice.
    const partly = reply.blocks.some((b) => b.type === 'tool')
    reply.blocks = partly ? [...reply.blocks, { type: 'notice', text: 'Tự chạy tiếp' }] : []
    reply.status = 'streaming'
    reply.error = null
    reply.model = chat.model
    // The user may have sent something while the pictures were read.
    if (this.running.has(chatId) || (await messages.count(chatId)) !== history.length) return true
    this.setBusy(chatId, true)
    this.emit({ type: 'message', message: reply })
    void this.run(chatId, chat.model, chat.focus, folders, claudeSessionId, contentOf(pictures, retryPrompt(promptOf(files, text), partly)), reply)
    return true
  }

  private async run(chatId: string, model: string, focus: string, dirs: string[], resume: string | null, content: unknown, reply: Message) {
    let flush: NodeJS.Timeout | undefined
    const show = (now = false) => {
      clearTimeout(flush)
      if (now) return this.emit({ type: 'message', message: { ...reply, blocks: [...reply.blocks] } })
      flush = setTimeout(() => show(true), FLUSH_MS)
    }
    const tool = (id: string) => reply.blocks.find((b): b is Extract<Block, { type: 'tool' }> => b.type === 'tool' && b.id === id)
    const denied = new Set<string>()
    const hooks = {
      text: (delta: string, fresh: boolean) => {
        const last = reply.blocks.at(-1)
        if (last?.type === 'text' && !fresh) last.text += delta
        else reply.blocks.push({ type: 'text', text: delta })
        show()
      },
      thinking: (delta: string, fresh: boolean) => {
        const last = reply.blocks.at(-1)
        if (last?.type === 'thinking' && !fresh) last.text += delta
        else reply.blocks.push({ type: 'thinking', text: delta })
        show()
      },
      notice: (text: string) => {
        reply.blocks.push({ type: 'notice', text })
        show(true)
      },
      toolStart: (id: string, name: string, input: Record<string, unknown>) => {
        const change = changeOf(name, input, name === 'Bash' ? null : current(input.file_path))
        const task = taskOf(name, input)
        reply.blocks.push({ type: 'tool', id, name, input: toolTarget(input), status: 'running', ...(change && { change }), ...(task && { task }) })
        // Saved as it goes: after a sudden shutdown, a next run must know that something was already done.
        void messages.save(reply).catch(() => {})
        show(true)
      },
      toolEnd: (id: string, ok: boolean, output: string) => {
        const block = tool(id)
        if (!block) return
        block.status = denied.has(id) ? 'denied' : ok ? 'done' : 'error'
        block.output = output
        show(true)
      },
      ask: async (toolUseId: string, name: string, input: Record<string, unknown>) => {
        const questions = name === 'AskUserQuestion' ? questionsOf(input) : []
        // Auto: Claude works from start to end without stopping to ask; only its own questions still wait for the user.
        if (!questions.length && this.settings().fullAccess) return true
        const chat = await chats.get(chatId).catch(() => null)
        if (!questions.length && chat && preAllowed(name, input, this.settings(), chat.chat.allowed)) return true
        const allowed = await this.ask({ id: randomUUID(), chatId, tool: name, input: toolTarget(input), ...(questions.length && { questions }) }, input)
        if (!allowed) denied.add(toolUseId)
        return allowed
      }
    }
    try {
      // A missing or signed-out CLI waits for the user's button in the app, then the message is sent again.
      const waiting = new AbortController()
      this.waiting.set(chatId, waiting)
      const result = await withClaudeRecovery(() => Promise.resolve().then(() => this.session(chatId, model, focus, dirs, resume).send(content, hooks)).catch(async (error: Error) => {
        // The CLI lost the saved conversation: start over without its memory rather than failing.
        if (!resume || !/No conversation found/i.test(error.message)) throw error
        this.close(chatId)
        return this.session(chatId, model, focus, dirs, null).send(content, hooks)
      }), waiting.signal)
      reply.status = 'done'
      reply.model = result.model ?? model
      reply.usage = result.usage
      await chats.update(chatId, { claudeSessionId: result.sessionId, preview: previewOf(reply.blocks) })
    } catch (error) {
      const stopped = error instanceof CancelledError && !this.quitting
      reply.status = stopped ? 'cancelled' : 'error'
      reply.error = stopped ? null : this.quitting ? INTERRUPTED : (error as Error).message
      // What was done before failing stays in Claude's memory for the next try.
      const session = this.live.get(chatId)?.sessionId
      if (!stopped && session && reply.blocks.length) await chats.update(chatId, { claudeSessionId: session }).catch(() => {})
      for (const block of reply.blocks) if (block.type === 'tool' && block.status === 'running') block.status = 'error'
    } finally {
      this.waiting.delete(chatId)
      clearTimeout(flush)
      this.dropQuestions(chatId)
      const saved = await messages.save(reply).catch(() => reply)
      // While quitting, nothing is left to tell and what was waiting stays in its list.
      if (!this.quitting) await this.finished(chatId, saved)
    }
  }

  private async finished(chatId: string, reply: Message) {
    this.emit({ type: 'message', message: reply })
    // Busy ends after the final message, so the UI knows how the reply ended before sending what was queued.
    this.setBusy(chatId, false)
    this.emit({ type: 'chats' })
    const outcome = await this.waitingRuns.settled(chatId, reply).catch(() => null)
    const title = await chats.get(chatId).then((c) => c.chat.title, () => null)
    if (title && reply.status === 'done') this.notify(`Claude đã trả lời · ${title}`, previewOf(reply.blocks) || 'Xong', chatId)
    // One that will be tried again is not worth a card every time.
    if (title && reply.status === 'error' && outcome !== 'again') {
      const gaveUp = outcome === 'gave-up' ? 'Đã thử nhiều lần, không tự chạy nữa. ' : ''
      this.notify(`Claude gặp lỗi · ${title}`, `${gaveUp}${reply.error ?? ''}`.slice(0, 200), chatId)
    }
  }

  /** The chat's Claude process: reused if its settings did not change, otherwise restarted (resuming the saved conversation). */
  private session(chatId: string, model: string, focus: string, dirs: string[], resume: string | null): AgentSession {
    const config = this.config(model, dirs, focus)
    const current = this.live.get(chatId)
    if (current?.alive && current.key === JSON.stringify(config)) return current
    current?.kill()
    const session = new AgentSession(config, current?.sessionId ?? resume)
    this.live.set(chatId, session)
    // Too many open: close the one unused the longest.
    const idle = [...this.live.entries()].filter(([, s]) => !s.busy).sort((a, b) => a[1].lastUsed - b[1].lastUsed)
    while (this.live.size > MAX_LIVE && idle.length) this.close(idle.shift()![0])
    return session
  }

  private ask(permission: Permission, input: Record<string, unknown>): Promise<boolean | Record<string, unknown>> {
    return new Promise((resolve) => {
      this.asked.set(permission.id, { permission, input, resolve })
      this.emit({ type: 'permission', permission })
      void chats.get(permission.chatId).then(
        ({ chat }) => this.notify(permission.questions ? `Claude hỏi bạn · ${chat.title}` : `Claude chờ bạn cho phép · ${chat.title}`, `${toolLabel(permission.tool)}: ${permission.input}`.slice(0, 200), chat.id),
        () => {}
      )
    })
  }

  /** The user's answer; `extra` carries the command pattern to always allow, or the choices for Claude's questions. */
  async answer(id: string, answer: Answer, extra: AnswerExtra = {}): Promise<void> {
    const asked = this.asked.get(id)
    if (!asked) return
    this.asked.delete(id)
    this.emit({ type: 'permission-done', id })
    if (answer === 'always') {
      const { tool } = asked.permission
      // A command is allowed by its pattern (`Bash(npm run *)`), never the whole shell.
      const entry = tool === 'Bash' ? (extra.pattern?.trim() ? `Bash(${extra.pattern.trim()})` : null) : tool
      const { chat } = await chats.get(asked.permission.chatId)
      if (entry && !chat.allowed.includes(entry)) await chats.update(chat.id, { allowed: [...chat.allowed, entry] })
      this.emit({ type: 'chats' })
    }
    if (answer !== 'deny' && extra.answers) return asked.resolve({ ...asked.input, answers: extra.answers })
    asked.resolve(answer !== 'deny')
  }

  /** Switched to Auto: questions still open are answered yes, so Claude goes on by itself. */
  allowAll(): void {
    for (const [id, asked] of [...this.asked]) if (!asked.permission.questions) void this.answer(id, 'allow')
  }

  /** The slash commands for a chat of this kind, from a short-lived CLI process (no message is sent, so nothing is spent). */
  async commands(model: string, focus: string): Promise<Command[]> {
    const session = new AgentSession(this.config(model, [], focus), null)
    const timer = setTimeout(() => session.kill(), 15_000)
    try {
      return await session.commands()
    } finally {
      clearTimeout(timer)
      session.kill()
    }
  }

  private dropQuestions(chatId: string) {
    for (const [id, asked] of this.asked) {
      if (asked.permission.chatId !== chatId) continue
      this.asked.delete(id)
      asked.resolve(false)
      this.emit({ type: 'permission-done', id })
    }
  }

  private setBusy(chatId: string, busy: boolean) {
    if (busy) this.running.add(chatId)
    else this.running.delete(chatId)
    this.emit({ type: 'busy', chatId, busy })
  }

  /** Stops the reply being written: the process is closed and the next message resumes the conversation from disk. */
  stop(chatId: string): void {
    this.waitingRuns.drop(chatId)
    this.waiting.get(chatId)?.abort(new CancelledError())
    this.dropQuestions(chatId)
    this.close(chatId)
  }

  close(chatId: string): void {
    this.live.get(chatId)?.kill()
    this.live.delete(chatId)
  }

  /** Settings changed (tools, folder, MCP): idle processes restart on the next message anyway; close them now to free memory. */
  closeIdle(): void {
    for (const [chatId, session] of this.live) if (!session.busy) this.close(chatId)
  }

  private sweep() {
    const now = Date.now()
    for (const [chatId, session] of this.live) if (!session.busy && now - session.lastUsed > IDLE_MS) this.close(chatId)
  }

  isRunning(chatId: string): boolean {
    return this.running.has(chatId)
  }

  dispose(): void {
    this.quitting = true
    clearInterval(this.sweeper)
    for (const chatId of [...this.live.keys()]) this.close(chatId)
  }
}
