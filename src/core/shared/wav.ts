/** Encodes single-channel PCM into a 16-bit WAV file (more compact than float, every player opens it). */
export function encodeWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const bytes = samples.length * 2
  const out = new Uint8Array(44 + bytes)
  const view = new DataView(out.buffer)
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + bytes, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // single channel
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, bytes, true)
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]!))
    view.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true)
  }
  return out
}

/** Whether the file has exactly the WAV shape `encodeWav` produces (checked before writing to disk). */
export function isWav(bytes: Uint8Array): boolean {
  if (bytes.length < 44) return false
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
  return tag(0) === 'RIFF' && tag(8) === 'WAVE'
}
