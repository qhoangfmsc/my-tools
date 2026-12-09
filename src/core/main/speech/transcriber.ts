/** Transcribes a short recording with whisper.cpp on the machine: for mini apps that only need it occasionally. */
import { rms, SAMPLE_RATE } from '../../shared/audio'
import { findBinary, whisperModel } from '../env'
import { WhisperServer } from './whisper'

/** When not used for a while, shut down whisper-server to give back RAM. */
const IDLE_MS = 5 * 60_000

export function createTranscriber(language: string) {
  const whisper = new WhisperServer(() => ({ binary: findBinary('whisper-server'), model: whisperModel() }))
  let idle: NodeJS.Timeout | undefined
  let queue: Promise<unknown> = Promise.resolve()
  return {
    /** `samples`: single-channel PCM at `SAMPLE_RATE`. Returns an empty string if nothing was heard. */
    transcribe(samples: Float32Array): Promise<string> {
      // Too short or nearly silent: Whisper tends to "invent" sentences.
      if (samples.length < SAMPLE_RATE * 0.4 || rms(samples) < 0.003) return Promise.resolve('')
      clearTimeout(idle)
      const result = queue.then(async () => (await whisper.transcribe(samples, language)).text)
      queue = result.catch(() => {}).then(() => {
        clearTimeout(idle)
        idle = setTimeout(() => whisper.dispose(), IDLE_MS)
      })
      return result
    },
    dispose() {
      clearTimeout(idle)
      whisper.dispose()
    }
  }
}
