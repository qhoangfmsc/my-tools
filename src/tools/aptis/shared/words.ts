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
  /** Từ học thuật (NAWL), xếp sau mọi từ thông dụng (NGSL). */
  a?: 1
}

export const WORDS = data as unknown as VocabWord[]
export const wordByName = new Map(WORDS.map((w) => [w.w, w]))
export const wordCard = (word: string) => `v|${word}`

/** Từ học được theo thứ tự thông dụng. */
export const LEARNABLE = WORDS.filter((w) => !w.s && w.v)
export const NEW_WORDS = 10

/** Số ngẫu nhiên lặp lại được theo một chuỗi hạt giống (cùng ngày, cùng buổi thì cùng kết quả). */
function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
  let a = (h = (h << 13) | (h >>> 19)) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const isLearned = (cards: Record<string, unknown>, word: VocabWord) => wordCard(word.w) in cards

/** Đã đi hết cả kho: từ nay mỗi ngày là 10 từ bất kỳ (ôn lại từ cũ, từ học thuật…). */
export const wordsExhausted = (cards: Record<string, unknown>) => LEARNABLE.every((w) => isLearned(cards, w))

/**
 * Từ của buổi học: những từ chưa học đầu danh sách theo độ thông dụng. Hết từ chưa học (hoặc chỉ còn lẻ)
 * thì lấy từ bất kỳ trong kho, kể cả từ đã học và từ học thuật; `seed` giữ cho danh sách không đổi trong buổi.
 */
export const nextWords = (cards: Record<string, unknown>, count = NEW_WORDS, seed = '') => {
  const out: VocabWord[] = []
  for (const word of LEARNABLE) {
    if (!isLearned(cards, word)) out.push(word)
    if (out.length === count) return out
  }
  const random = seededRandom(`${seed}:${out.length}`)
  const pool = LEARNABLE.filter((w) => !out.includes(w))
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]!)
  return out
}

/** Tiến độ kho từ: đã học bao nhiêu trên tổng số, phần thông dụng và phần học thuật riêng. */
export function wordProgress(cards: Record<string, { box: number }>) {
  const learned = LEARNABLE.filter((w) => isLearned(cards, w))
  const strong = learned.filter((w) => cards[wordCard(w.w)]!.box >= 3)
  const academic = LEARNABLE.filter((w) => w.a)
  return {
    total: LEARNABLE.length,
    learned: learned.length,
    left: LEARNABLE.length - learned.length,
    /** Thẻ đã lên hộp 3 trở lên: nhớ chắc, ôn cách vài ngày. */
    strong: strong.length,
    common: { learned: learned.filter((w) => !w.a).length, total: LEARNABLE.length - academic.length },
    academic: { learned: learned.filter((w) => w.a).length, total: academic.length }
  }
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
