// Câu Whisper hay "bịa" ra khi gặp tiếng ồn hoặc im lặng.
const HALLUCINATIONS = [
  /subscribe cho kênh/i,
  /không bỏ lỡ những video/i,
  /^(thanks|thank you) for watching[.!]*$/i,
  /amara\.org/i
]

/** Bỏ chú thích kiểu [nhạc], (cười) và các câu bịa; rỗng là không có lời nào. */
export function cleanTranscript(raw: string): string {
  const text = raw
    .replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!/[\p{L}\p{N}]/u.test(text)) return ''
  return HALLUCINATIONS.some((r) => r.test(text)) ? '' : text
}
