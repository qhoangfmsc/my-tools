/** Audio constants and calculations shared by main and the UI. */

/** Sample rate that Whisper and VAD need. */
export const SAMPLE_RATE = 16_000

/** Average loudness (RMS) of a block of PCM samples, 0 is silence. */
export function rms(samples: Float32Array): number {
  let sum = 0
  for (const v of samples) sum += v * v
  return samples.length ? Math.sqrt(sum / samples.length) : 0
}
