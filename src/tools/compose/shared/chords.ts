/** Hợp âm viết ngay trong lời, giữa hai ngoặc vuông: "Mưa [Am]rơi trên [G]phố". */
const CHORD = /\[([A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M)?\d*(?:\/[A-G][#b]?)?)\]/g

export interface Part {
  /** Hợp âm đứng trước đoạn chữ này (nếu có). */
  chord?: string
  text: string
}

/** Tách hợp âm khỏi một câu: chữ thuần và các đoạn kèm hợp âm. Ngoặc không phải hợp âm thì giữ nguyên như chữ. */
export function parseChords(raw: string): { text: string; parts: Part[] } {
  const parts: Part[] = []
  let last = 0
  let chord: string | undefined
  for (const m of raw.matchAll(CHORD)) {
    const before = raw.slice(last, m.index)
    if (before || chord) parts.push({ chord, text: before })
    chord = m[1]
    last = m.index + m[0].length
  }
  const rest = raw.slice(last)
  if (rest || chord) parts.push({ chord, text: rest })
  const clean = parts.map((p) => p.text).join('')
  return { text: clean, parts: parts.length ? parts : [{ text: '' }] }
}

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

function shiftNote(note: string, steps: number): string {
  const at = SHARP.indexOf(note) >= 0 ? SHARP.indexOf(note) : FLAT.indexOf(note)
  if (at < 0) return note
  const to = (((at + steps) % 12) + 12) % 12
  // Hợp âm gốc có giáng thì giữ giáng; còn lại dùng thăng.
  return (note.includes('b') ? FLAT : SHARP)[to]!
}

/** Chuyển hợp âm lên/xuống `steps` nửa cung, cả nốt bass ("C/E"). */
export function transposeChord(chord: string, steps: number): string {
  if (!steps) return chord
  return chord.replace(/[A-G][#b]?/g, (note) => shiftNote(note, steps))
}

/** Bỏ hợp âm khỏi một đoạn chữ dài (nhiều dòng): dùng cho xem trước và tìm kiếm. */
export const stripChords = (text: string) => parseChords(text).text
