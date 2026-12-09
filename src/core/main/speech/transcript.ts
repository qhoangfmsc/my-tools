// Sentences Whisper tends to "invent" when it hears noise or silence.
const HALLUCINATIONS = [
  /subscribe cho kênh/i,
  /không bỏ lỡ những video/i,
  /^(thanks|thank you) for watching[.!]*$/i,
  /amara\.org/i
]

/** Strips annotations like [music], (laughs) and the invented sentences; empty means no speech at all. */
export function cleanTranscript(raw: string): string {
  const text = raw
    .replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!/[\p{L}\p{N}]/u.test(text)) return ''
  return HALLUCINATIONS.some((r) => r.test(text)) ? '' : text
}
