/** 3000 từ thông dụng (NGSL + học thuật NAWL). Nguồn và giấy phép: data/SOURCES.md. */
import data from './data/words.json'

export interface VocabWord {
  w: string
  /** Các dạng biến đổi: books, booked… */
  f: string[]
  /** Phiên âm Mỹ. */
  i?: string
  /** Nghĩa tiếng Việt, mỗi từ loại cách nhau bằng " · ". */
  v?: string
  /** Định nghĩa tiếng Anh đơn giản. */
  d?: string
  x?: [en: string, vi: string]
  /** Hai câu ví dụ nữa (cùng từ loại với nghĩa đang học), để đủ ba câu. */
  e?: [en: string, vi: string][]
  /** Động từ: [V1, V2, V3, V-ing]. */
  t?: [string, string, string, string]
  /** Họ từ: [từ, từ loại, nghĩa]; phần tử đầu là gốc. */
  m?: [word: string, pos: string, vi: string][]
  /** Từ chức năng (the, of, be…): đã nằm trong bài ngữ pháp. */
  s?: 1
}

export const WORDS = data as unknown as VocabWord[]
export const wordByName = new Map(WORDS.map((w) => [w.w, w]))
export const wordCard = (word: string) => `v|${word}`

/** Từ học được theo thứ tự thông dụng. */
export const LEARNABLE = WORDS.filter((w) => !w.s && w.v)
export const NEW_WORDS = 10

export const nextWords = (cards: Record<string, unknown>, count = NEW_WORDS) => {
  const out: VocabWord[] = []
  for (const word of LEARNABLE) {
    if (!(wordCard(word.w) in cards)) out.push(word)
    if (out.length === count) break
  }
  return out
}

export const shortMeaning = (word: VocabWord) => word.v?.split(' · ')[0] ?? ''

/** Tên đầy đủ của từ loại, không viết tắt. */
export const POS_NAMES: Record<string, string> = {
  n: 'Noun - danh từ', v: 'Verb - động từ', adj: 'Adjective - tính từ', adv: 'Adverb - trạng từ', prep: 'Preposition - giới từ',
  conj: 'Conjunction - liên từ', pron: 'Pronoun - đại từ', det: 'Determiner - từ hạn định', num: 'Numeral - số từ', intj: 'Interjection - thán từ'
}

/** Từ loại và nghĩa của từ loại đang học: "(v) thích" -> { pos: 'v', vi: 'thích' }. */
export function mainSense(word: VocabWord) {
  const m = /^\(([a-z]+)\)\s*(.*)$/.exec(word.v?.split(' · ')[0] ?? '')
  return { pos: m?.[1] ?? '', vi: m?.[2] ?? word.v ?? '' }
}

/** Cả ba câu ví dụ của từ. */
export const allExamples = (word: VocabWord) => (word.x ? [word.x, ...(word.e ?? [])] : [])
