import type { VoiceEvent, Message, Settings } from '../../shared/types'
import { CancelledError, type AIProvider } from '../../../../core/main/ai/claude'
import { buildPrompt, formatTranscript } from '../ai/prompt'
import { messages, segments, sessions } from '../repositories'

interface Job {
  sessionId: string
  assistant: Message
  prompt: string
}

/** Sequential queue: the question sent first is answered first. */
export class ChatService {
  private jobs: Job[] = []
  private running: Job | null = null
  private preparing: Promise<unknown> = Promise.resolve()

  constructor(
    private readonly ai: AIProvider,
    private readonly settings: () => Settings,
    private readonly emit: (event: VoiceEvent) => void
  ) {}

  /** Runs the preparation sequentially so two presses of Send do not send the transcript twice. */
  private serial<T>(work: () => Promise<T>): Promise<T> {
    const next = this.preparing.then(work, work)
    this.preparing = next.catch(() => {})
    return next
  }

  get busy(): boolean {
    return this.running !== null || this.jobs.length > 0
  }

  sendTranscript(sessionId: string): Promise<void> {
    return this.serial(async () => {
      const unsent = await segments.unsent(sessionId)
      if (!unsent.length) return
      const content = formatTranscript(unsent)
      await this.createTurn(sessionId, content, unsent.map((s) => s.id))
      this.emit({ type: 'reload', sessionId })
    })
  }

  sendText(sessionId: string, text: string): Promise<void> {
    return this.serial(() => this.createTurn(sessionId, text, []))
  }

  private async createTurn(sessionId: string, content: string, segmentIds: string[]) {
    // Fixes the model at send time: changing the model later does not affect a waiting question.
    const { context, model } = await sessions.get(sessionId)
    const prompt = buildPrompt(this.settings(), context, content, segmentIds.length > 0)
    const { user, assistant } = await messages.createTurn(sessionId, content, prompt, segmentIds, model)
    this.emit({ type: 'message', message: user })
    this.emit({ type: 'message', message: assistant })
    this.emit({ type: 'sessions' })
    this.enqueue({ sessionId, assistant, prompt })
  }

  retry(messageId: string): Promise<void> {
    return this.serial(async () => {
      const { assistant, content, fromVoice } = await messages.retryTarget(messageId)
      if (assistant.status === 'pending' || assistant.status === 'streaming') return
      // Rewrites using the suggestion language, context and model chosen right now.
      const { model, context } = await sessions.get(assistant.sessionId)
      const prompt = buildPrompt(this.settings(), context, content, fromVoice)
      // A finished answer clicked again means wanting a different phrasing.
      const again = assistant.status === 'done' ? `${prompt}\n\nGive a different way of answering than last time.` : prompt
      const reset = await messages.update(messageId, { status: 'pending', content: '', error: null, model })
      this.emit({ type: 'message', message: reset })
      this.enqueue({ sessionId: reset.sessionId, assistant: reset, prompt: again })
    })
  }

  private enqueue(job: Job) {
    this.jobs.push(job)
    void this.drain()
  }

  private async drain() {
    if (this.running) return
    const job = this.jobs.shift()
    if (!job) return
    this.running = job
    const { sessionId } = job
    const id = job.assistant.id
    let streamed = ''
    try {
      const session = await sessions.get(sessionId)
      this.emit({ type: 'message', message: await messages.update(id, { status: 'streaming' }) })
      const response = await this.ai.send({
        appSessionId: sessionId,
        claudeSessionId: session.claudeSessionId,
        prompt: job.prompt,
        model: job.assistant.model ?? session.model,
        onDelta: (text) => {
          streamed += text
          this.emit({ type: 'delta', sessionId, messageId: id, text })
        }
      })
      if (response.claudeSessionId !== session.claudeSessionId) {
        await sessions.setClaudeSession(sessionId, response.claudeSessionId)
      }
      this.emit({ type: 'message', message: await messages.update(id, { status: 'done', content: response.text }) })
    } catch (error) {
      const cancelled = error instanceof CancelledError
      try {
        const message = await messages.update(id, {
          status: cancelled ? 'cancelled' : 'error', content: streamed, error: (error as Error).message
        })
        this.emit({ type: 'message', message })
      } catch (dbError) {
        // The session may have been deleted, or the DB lost its connection.
        if (!cancelled) this.emit({ type: 'error', message: `${(error as Error).message} / ${(dbError as Error).message}` })
      }
    } finally {
      this.running = null
      void this.drain()
    }
  }

  async cancel(sessionId?: string): Promise<void> {
    const dropped = this.jobs.filter((j) => !sessionId || j.sessionId === sessionId)
    this.jobs = this.jobs.filter((j) => !dropped.includes(j))
    for (const job of dropped) {
      const message = await messages.update(job.assistant.id, { status: 'cancelled' }).catch(() => null)
      if (message) this.emit({ type: 'message', message })
    }
    if (this.running && (!sessionId || this.running.sessionId === sessionId)) this.ai.cancel()
  }
}
