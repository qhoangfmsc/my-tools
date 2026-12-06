/** Chép lời tiếng Anh bằng whisper.cpp trên máy; dùng chung bộ model với tool Dịch giọng nói. */
import { join } from 'node:path'
import { findBinary } from '../../../core/main/env'
import { modelsDir } from '../../voice-assistant/main/env'
import { WhisperServer } from '../../voice-assistant/main/speech/whisper'
import { SAMPLE_RATE } from '../shared/audio'

const MODEL = 'ggml-small.bin'
/** Không dùng một lúc thì tắt whisper-server để trả RAM. */
const IDLE_MS = 5 * 60_000

export function createTranscriber() {
  const whisper = new WhisperServer(() => ({ binary: findBinary('whisper-server'), model: join(modelsDir(), MODEL) }))
  let idle: NodeJS.Timeout | undefined
  let queue: Promise<unknown> = Promise.resolve()
  return {
    transcribe(samples: Float32Array): Promise<string> {
      // Quá ngắn hoặc gần như im lặng: Whisper hay "bịa" ra câu.
      let energy = 0
      for (const v of samples) energy += v * v
      if (samples.length < SAMPLE_RATE * 0.4 || Math.sqrt(energy / samples.length) < 0.003) return Promise.resolve('')
      clearTimeout(idle)
      const result = queue.then(async () => (await whisper.transcribe(samples, 'en')).text)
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
