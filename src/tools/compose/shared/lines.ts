import { parseChords, type Part } from './chords'
import { htmlToText } from './text'
import { LIMITS } from './types'

export type LyricBlock = { kind: 'heading'; text: string } | { kind: 'line'; text: string; key: string; parts: Part[] }

const HEADING = '\u0004'
/** Hết câu: sau dấu chấm, chấm hỏi, chấm than hoặc ba chấm, có khoảng trắng. "3.5" không bị tách vì sau dấu chấm không có khoảng trắng. */
const SENTENCE_END = /(?<=[.!?…])\s+/u

/** Khóa so khớp một câu với bản ghi: bỏ hoa thường, khoảng trắng thừa và dấu câu ở cuối, để thêm dấu chấm vào không làm mất bản ghi. */
export const lineKey = (text: string) =>
  text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').replace(/[\s.,;:!?…]+$/u, '').trim().slice(0, LIMITS.label)

/** Chữ lưu cùng bản ghi để biết nó thuộc câu nào. */
export const lineLabel = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, LIMITS.label)

/**
 * Lời bài hát thành từng câu để hát và thu âm: mỗi dòng là một câu, dòng dài cũng tách ở dấu chấm/hỏi/than.
 * Dòng đặt là "Tên đoạn" (Verse, Chorus…) thành tiêu đề nhóm, không phải câu hát. Hợp âm [Am] được tách khỏi chữ của câu.
 */
export function lyricBlocks(html: string): LyricBlock[] {
  const marked = html.replace(/<h[1-6][^>]*>/gi, (tag) => `${tag}${HEADING}`)
  const blocks: LyricBlock[] = []
  for (const row of htmlToText(marked).split('\n')) {
    const heading = row.startsWith(HEADING)
    const text = row.replace(HEADING, '').trim()
    if (!text) continue
    if (heading) {
      blocks.push({ kind: 'heading', text })
      continue
    }
    for (const piece of text.split(SENTENCE_END)) {
      const { text: sentence, parts } = parseChords(piece.trim())
      const clean = sentence.trim()
      if (clean) blocks.push({ kind: 'line', text: clean, key: lineKey(clean), parts })
    }
  }
  return blocks
}
