/** Chép lời một đoạn ghi ngắn bằng whisper.cpp trên máy: dành cho mini app chỉ thỉnh thoảng mới cần. */
import { rms, SAMPLE_RATE } from '../../shared/audio'
import { findBinary, whisperModel } from '../env'
import { WhisperServer } from './whisper'

/** Không dùng một lúc thì tắt whisper-server để trả RAM. */
const IDLE_MS = 5 * 60_000

export function createTranscriber(language: string) {
  const whisper = new WhisperServer(() => ({ binary: findBinary('whisper-server'), model: whisperModel() }))
  let idle: NodeJS.Timeout | undefined
  let queue: Promise<unknown> = Promise.resolve()
  return {
    /** `samples`: PCM một kênh ở `SAMPLE_RATE`. Trả về chuỗi rỗng nếu không nghe thấy gì. */
    transcribe(samples: Float32Array): Promise<string> {
      // Quá ngắn hoặc gần như im lặng: Whisper hay "bịa" ra câu.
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
