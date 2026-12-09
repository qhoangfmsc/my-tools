import { SAMPLE_RATE, Segmenter, type SpeechProbability, type SpeechSegment } from '../audio/segmenter'
import type { SpeechToTextProvider } from '../../../../core/main/speech/whisper'
import type { AudioSource } from '../../shared/types'

export interface TranscribedSegment {
  sessionId: string
  source: AudioSource
  language: string | null
  content: string
  startMs: number
  endMs: number
}

interface PipelineEvents {
  /** stoppedAt: the moment (ms epoch) the speech in this segment ended. */
  segment(segment: TranscribedSegment, stoppedAt: number): Promise<void>
  partial(sessionId: string, source: AudioSource, text: string): void
  pending(count: number): void
  error(error: Error): void
}

export interface PipelineOptions {
  stt: SpeechToTextProvider
  createVad: () => Promise<SpeechProbability>
  events: PipelineEvents
  language: () => string
  silenceMs: () => number
  partialEveryMs?: number
}

interface Channel {
  segmenter: Segmenter
  /** A promise chain so a source's frames are always processed in order. */
  chain: Promise<void>
}

/** Audio → VAD → Whisper. Only one recognition runs at a time to keep the order. */
export class TranscriptionPipeline {
  private channels = new Map<AudioSource, Promise<Channel>>()
  private queue: Promise<void> = Promise.resolve()
  private pending = 0
  private partialBusy = false
  private timer: NodeJS.Timeout | null = null

  constructor(private readonly o: PipelineOptions) {}

  open(sessionId: string): PipelineRun {
    this.channels.clear()
    if (this.timer) clearInterval(this.timer)
    const every = this.o.partialEveryMs ?? 1500
    if (every > 0) this.timer = setInterval(() => void this.partial(sessionId), every)
    return {
      push: (source, samples) => this.push(sessionId, source, samples),
      flush: () => this.flush(),
      busy: () => this.busy(),
      close: async () => {
        if (this.timer) clearInterval(this.timer)
        this.timer = null
        await this.flush()
        this.channels.clear()
      }
    }
  }

  private channel(sessionId: string, source: AudioSource): Promise<Channel> {
    let channel = this.channels.get(source)
    if (!channel) {
      channel = this.o.createVad().then((vad) => ({
        segmenter: new Segmenter(vad, (s) => this.enqueue(sessionId, source, s), { silenceMs: this.o.silenceMs() }),
        chain: Promise.resolve()
      }))
      this.channels.set(source, channel)
      channel.catch((e) => this.o.events.error(e as Error))
    }
    return channel
  }

  private async push(sessionId: string, source: AudioSource, samples: Float32Array): Promise<void> {
    const channel = await this.channel(sessionId, source)
    channel.chain = channel.chain.then(() => channel.segmenter.push(samples)).catch((e) => this.o.events.error(e as Error))
    return channel.chain
  }

  private enqueue(sessionId: string, source: AudioSource, segment: SpeechSegment) {
    const stoppedAt = Date.now() - (segment.trailingMs ?? 0)
    this.o.events.pending(++this.pending)
    this.queue = this.queue.then(async () => {
      try {
        const result = await this.o.stt.transcribe(segment.samples, this.o.language())
        if (result.text) {
          await this.o.events.segment({
            sessionId, source, language: result.language, content: result.text,
            startMs: segment.startMs, endMs: segment.endMs
          }, stoppedAt)
        }
      } catch (error) {
        this.o.events.error(error as Error)
      } finally {
        this.o.events.pending(--this.pending)
      }
    })
  }

  /** A source is still speaking or a segment is still waiting for recognition. */
  private async busy(): Promise<boolean> {
    if (this.pending > 0) return true
    for (const promise of this.channels.values()) {
      const channel = await promise.catch(() => null)
      if (channel?.segmenter.snapshot()) return true
    }
    return false
  }

  private async partial(sessionId: string) {
    if (this.partialBusy || this.pending > 0) return
    this.partialBusy = true
    try {
      for (const [source, promise] of this.channels) {
        const { segmenter } = await promise
        const snapshot = segmenter.snapshot()
        if (!snapshot || snapshot.samples.length < SAMPLE_RATE) continue
        const generation = segmenter.generation
        const result = await this.o.stt.transcribe(snapshot.samples, this.o.language())
        if (generation === segmenter.generation && result.text) this.o.events.partial(sessionId, source, result.text)
      }
    } catch {
      // partial is only a preview; a real error is reported in the final segment
    } finally {
      this.partialBusy = false
    }
  }

  /** Closes every unfinished segment and waits for recognition to finish. */
  private async flush(): Promise<void> {
    for (const promise of this.channels.values()) {
      const channel = await promise.catch(() => null)
      if (!channel) continue
      channel.chain = channel.chain.then(() => channel.segmenter.flush())
      await channel.chain
    }
    await this.queue
  }
}

export interface PipelineRun {
  push(source: AudioSource, samples: Float32Array): Promise<void>
  flush(): Promise<void>
  busy(): Promise<boolean>
  close(): Promise<void>
}
