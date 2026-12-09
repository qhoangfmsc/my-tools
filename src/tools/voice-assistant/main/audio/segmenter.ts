import { SAMPLE_RATE } from '../../../../core/shared/audio'

export { SAMPLE_RATE }
export const FRAME_SIZE = 512
const FRAME_MS = (FRAME_SIZE / SAMPLE_RATE) * 1000

export interface SpeechSegment {
  /** The silence at the end of a segment counted up to the cut. */
  trailingMs?: number
  samples: Float32Array
  startMs: number
  endMs: number
}

export interface SegmenterOptions {
  silenceMs: number
  minSpeechMs?: number
  maxSegmentMs?: number
  preRollMs?: number
  startThreshold?: number
  endThreshold?: number
}

export type SpeechProbability = (frame: Float32Array) => Promise<number>

/** Cuts a 16 kHz mono PCM stream into segments with speech based on the VAD probability. */
export class Segmenter {
  private rest = new Float32Array(0)
  private preRoll: Float32Array[] = []
  private frames: Float32Array[] = []
  private frameIndex = 0
  private startIndex = 0
  private voiced = 0
  private silent = 0
  private readonly o: Required<SegmenterOptions>
  /** Increments each time a segment ends, used to discard stale partials. */
  generation = 0

  constructor(
    private readonly probability: SpeechProbability,
    private readonly emit: (segment: SpeechSegment) => void,
    options: SegmenterOptions
  ) {
    this.o = {
      minSpeechMs: 250, maxSegmentMs: 12000, preRollMs: 300,
      startThreshold: 0.5, endThreshold: 0.35, ...options
    }
  }

  async push(samples: Float32Array): Promise<void> {
    const data = new Float32Array(this.rest.length + samples.length)
    data.set(this.rest)
    data.set(samples, this.rest.length)
    let offset = 0
    for (; offset + FRAME_SIZE <= data.length; offset += FRAME_SIZE) {
      await this.frame(data.slice(offset, offset + FRAME_SIZE))
    }
    this.rest = data.slice(offset)
  }

  private async frame(frame: Float32Array) {
    const p = await this.probability(frame)
    const index = this.frameIndex++
    if (this.frames.length === 0) {
      if (p >= this.o.startThreshold) {
        this.startIndex = index - this.preRoll.length
        this.frames = [...this.preRoll, frame]
        this.preRoll = []
        this.voiced = 1
        this.silent = 0
      } else {
        this.preRoll.push(frame)
        if (this.preRoll.length > this.o.preRollMs / FRAME_MS) this.preRoll.shift()
      }
      return
    }
    this.frames.push(frame)
    if (p >= this.o.endThreshold) {
      this.voiced++
      this.silent = 0
    } else {
      this.silent++
    }
    if (this.silent * FRAME_MS >= this.o.silenceMs || this.frames.length * FRAME_MS >= this.o.maxSegmentMs) {
      this.flush()
    }
  }

  /** Closes the segment being spoken (if any), e.g. when the user stops recording. */
  flush(): void {
    if (this.frames.length === 0) return
    const segment = this.voiced * FRAME_MS >= this.o.minSpeechMs ? { ...this.snapshot()!, trailingMs: this.silent * FRAME_MS } : null
    this.frames = []
    this.voiced = 0
    this.silent = 0
    this.generation++
    if (segment) this.emit(segment)
  }

  snapshot(): SpeechSegment | null {
    if (this.frames.length === 0) return null
    const samples = new Float32Array(this.frames.length * FRAME_SIZE)
    this.frames.forEach((f, i) => samples.set(f, i * FRAME_SIZE))
    return {
      samples,
      startMs: Math.round(this.startIndex * FRAME_MS),
      endMs: Math.round((this.startIndex + this.frames.length) * FRAME_MS)
    }
  }
}
