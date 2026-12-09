import type { VoiceEvent, AudioSource, RecordingState, Settings } from '../../shared/types'
import { decodeFile } from '../speech/import'
import type { PipelineRun, TranscriptionPipeline } from '../speech/pipeline'
import type { WhisperServer } from '../../../../core/main/speech/whisper'
import type { ChatService } from './chat'

/** When the time comes and someone is still speaking or busy, wait this much longer then check again. */
const RETRY_MS = 400

/** Recording state machine. Runs in the main process so hiding the overlay stops nothing. */
export class Recorder {
  state: RecordingState = 'idle'
  sessionId: string | null = null
  private run: PipelineRun | null = null
  private importing: AbortController | null = null
  private turnTimer: NodeJS.Timeout | undefined

  constructor(
    private readonly pipeline: TranscriptionPipeline,
    private readonly whisper: WhisperServer,
    private readonly chat: ChatService,
    private readonly settings: () => Settings,
    private readonly emit: (event: VoiceEvent) => void
  ) {}

  private set(state: RecordingState) {
    if (state !== 'recording') clearTimeout(this.turnTimer)
    this.state = state
    this.emit({ type: 'recording', state, sessionId: this.sessionId })
  }

  async start(sessionId: string): Promise<void> {
    if (this.state !== 'idle') throw new Error('Đang có một phiên ghi âm khác')
    this.sessionId = sessionId
    this.set('processing')
    try {
      await this.whisper.start()
    } catch (error) {
      this.sessionId = null
      this.set('idle')
      throw error
    }
    this.run = this.pipeline.open(sessionId)
    this.set('recording')
  }

  push(source: AudioSource, samples: Float32Array): void {
    if (this.state === 'recording' && !this.importing) void this.run?.push(source, samples)
  }

  async stop(): Promise<void> {
    if (this.importing) return this.cancelImport()
    if (this.state !== 'recording') return
    this.set('processing')
    await this.run!.close()
    this.run = null
    await this.submit()
    this.sessionId = null
    this.set('idle')
  }

  /** Called after each recognised segment: schedules a suggestion once speech has stopped for the number of seconds the user chose. */
  heard(stoppedAt: number): void {
    if (this.importing || this.state !== 'recording') return
    // The time already spent on sentence cutting and recognition also counts toward the waiting seconds.
    this.scheduleTurnEnd(this.settings().autoReplyDelay * 1000 - (Date.now() - stoppedAt))
  }

  private scheduleTurnEnd(ms: number) {
    clearTimeout(this.turnTimer)
    this.turnTimer = setTimeout(() => void this.endTurn(), Math.max(0, ms))
  }

  private async endTurn() {
    if (this.state !== 'recording' || !this.settings().autoReply) return
    if ((await this.run?.busy()) || this.chat.busy) return this.scheduleTurnEnd(RETRY_MS)
    if (this.state === 'recording') await this.submit()
  }

  /** Sends what has been heard immediately, without stopping the recording. */
  async sendNow(sessionId: string): Promise<void> {
    if (this.sessionId === sessionId && this.state === 'recording' && !this.importing) await this.run!.flush()
    await this.chat.sendTranscript(sessionId)
  }

  async importFile(sessionId: string, ffmpeg: string, file: string): Promise<void> {
    await this.start(sessionId)
    const abort = new AbortController()
    this.importing = abort
    const run = this.run!
    try {
      let sinceFlush = 0
      await decodeFile(ffmpeg, file, async (samples) => {
        // Cut small so too many segments do not pile into the recognition queue.
        for (let i = 0; i < samples.length; i += 16000) {
          if (abort.signal.aborted) return
          const chunk = samples.subarray(i, i + 16000)
          await run.push('File', chunk)
          sinceFlush += chunk.length
          if (sinceFlush >= 16000 * 60) {
            sinceFlush = 0
            await run.flush()
          }
        }
      }, abort.signal)
    } finally {
      this.set('processing')
      await run.close()
      this.run = null
      this.importing = null
      // Stopping midway still suggests based on what has been heard.
      await this.submit()
      this.sessionId = null
      this.set('idle')
    }
  }

  cancelImport(): void {
    this.importing?.abort()
  }

  /** Sends what has been heard to get a suggestion. Stopping recording always sends; the Auto button only applies while recording. */
  private async submit() {
    if (!this.sessionId) return
    await this.chat.sendTranscript(this.sessionId).catch((e) => this.emit({ type: 'error', message: (e as Error).message }))
  }
}
