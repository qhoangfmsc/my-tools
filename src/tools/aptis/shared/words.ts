/** 3000 common words (NGSL + academic NAWL). Source and licence: data/SOURCES.md. */
import data from './data/words.json'

export interface VocabWord {
  w: string
  /** Inflected forms: books, booked… */
  f: string[]
  /** American pronunciation. */
  i?: string
  /** Vietnamese meaning, parts of speech separated by " · ". */
  v?: string
  /** Simple English definition. */
  d?: string
  x?: [en: string, vi: string]
  /** Two more example sentences (same part of speech as the meaning being learned), to make three. */
  e?: [en: string, vi: string][]
  /** Verbs: [V1, V2, V3, V-ing]. */
  t?: [string, string, string, string]
  /** Word family: [word, part of speech, meaning]; the first element is the root. */
  m?: [word: string, pos: string, vi: string][]
  /** Function words (the, of, be…): already covered in grammar lessons. */
  s?: 1
  /** Academic words (NAWL), placed after all common words (NGSL). */
  a?: 1
}

export const WORDS = data as unknown as VocabWord[]
export const wordByName = new Map(WORDS.map((w) => [w.w, w]))
export const wordCard = (word: string) => `v|${word}`

/** Words learned in order of frequency. */
export const LEARNABLE = WORDS.filter((w) => !w.s && w.v)
export const NEW_WORDS = 10

/** Random numbers repeatable from a seed string (same day, same session gives the same result). */
function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
  h = (h << 13) | (h >>> 19)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const isLearned = (cards: Record<string, unknown>, word: VocabWord) => wordCard(word.w) in cards

/** The whole store has been covered: from now on each day is 10 arbitrary words (reviewing old words, academic words…). */
export const wordsExhausted = (cards: Record<string, unknown>) => LEARNABLE.every((w) => isLearned(cards, w))

/**
 * Words of the session: the first unlearned words in the list by frequency. When unlearned words run out (or only a few are left)
 * take any words from the store, including learned and academic words; `seed` keeps the list unchanged during the session.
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

/** Word store progress: how many learned out of the total, with the common and academic parts separate. */
export function wordProgress(cards: Record<string, { box: number }>) {
  const learned = LEARNABLE.filter((w) => isLearned(cards, w))
  const strong = learned.filter((w) => cards[wordCard(w.w)]!.box >= 3)
  const academic = LEARNABLE.filter((w) => w.a)
  return {
    total: LEARNABLE.length,
    learned: learned.length,
    left: LEARNABLE.length - learned.length,
    /** Cards that have reached box 3 or higher: firmly remembered, reviewed every few days. */
    strong: strong.length,
    common: { learned: learned.filter((w) => !w.a).length, total: LEARNABLE.length - academic.length },
    academic: { learned: learned.filter((w) => w.a).length, total: academic.length }
  }
}

export const shortMeaning = (word: VocabWord) => word.v?.split(' · ')[0] ?? ''

/** Full name of the part of speech, not abbreviated. */
export const POS_NAMES: Record<string, string> = {
  n: 'Noun - danh từ', v: 'Verb - động từ', adj: 'Adjective - tính từ', adv: 'Adverb - trạng từ', prep: 'Preposition - giới từ',
  conj: 'Conjunction - liên từ', pron: 'Pronoun - đại từ', det: 'Determiner - từ hạn định', num: 'Numeral - số từ', intj: 'Interjection - thán từ'
}

/** Part of speech and meaning of the one being learned: "(v) like" -> { pos: 'v', vi: <Vietnamese meaning> }. */
export function mainSense(word: VocabWord) {
  const m = /^\(([a-z]+)\)\s*(.*)$/.exec(word.v?.split(' · ')[0] ?? '')
  return { pos: m?.[1] ?? '', vi: m?.[2] ?? word.v ?? '' }
}

/** All three example sentences of the word. */
export const allExamples = (word: VocabWord) => (word.x ? [word.x, ...(word.e ?? [])] : [])
