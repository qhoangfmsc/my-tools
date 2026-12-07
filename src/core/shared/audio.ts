/** Hằng số và phép tính âm thanh dùng chung cho main lẫn giao diện. */

/** Tần số lấy mẫu mà Whisper và VAD cần. */
export const SAMPLE_RATE = 16_000

/** Độ to trung bình (RMS) của một khối mẫu PCM, 0 là im lặng. */
export function rms(samples: Float32Array): number {
  let sum = 0
  for (const v of samples) sum += v * v
  return samples.length ? Math.sqrt(sum / samples.length) : 0
}
