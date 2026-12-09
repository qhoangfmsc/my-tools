export const STAGES = [
  { id: 'start', label: 'Nền tảng', hint: 'Chữ cái, số, ngày giờ, câu chào' },
  { id: 'a1', label: 'A1', hint: 'Câu cơ bản, hiện tại đơn và tiếp diễn' },
  { id: 'a2', label: 'A2', hint: 'Quá khứ, tương lai, so sánh, giao tiếp hằng ngày' },
  { id: 'b1', label: 'B1', hint: 'Hoàn thành, điều kiện, bị động, viết và nói Aptis' },
  { id: 'b2', label: 'B2', hint: 'Cấu trúc nâng cao, từ học thuật, lập luận' }
] as const
export type Stage = (typeof STAGES)[number]['id']

/** Shelf categories: practice, VOA course, basics, grammar, vocabulary, word families, communication, writing & academic, exam strategy. */
export type Category = 'unit' | 'course' | 'basic' | 'grammar' | 'vocab' | 'family' | 'talk' | 'writing' | 'exam'

/** A 3-option multiple-choice question like Aptis; the right answer is always written first and shuffled only when shown. */
export type Choice = [stem: string, right: string, wrong1: string, wrong2: string, why?: string]

/** A line you can click to listen to: the displayed text, the text read aloud, the meaning or pronunciation. */
export interface Row { label: string; say: string; note: string }

export interface Word { emoji: string; en: string; vi: string; ex: string }

export interface Family {
  emoji: string
  base: string
  vi: string
  forms: { pos: string; word: string }[]
  gap: { sentence: string; answer: string }
}

/** Timeline drawn for the tenses: past on the left, "now" at 50, future on the right. */
export interface Timeline { label: string; points?: number[]; span?: [number, number]; wave?: boolean }

/** A situational practice lesson: listen to a model, learn the sentences, swap words, speak, write. */
export interface Practical {
  emoji: string
  /** Number of VOA lessons on the same topic. */
  voa: number[]
  phrases: [en: string, vi: string][]
  patterns: { frame: string; vi: string; options: string[] }[]
  model: [en: string, vi: string][]
  dialogue: [who: string, text: string][]
  /** Comprehension questions for a dialogue. */
  check: Choice[]
  talk: [question: string, sample: string][]
  writing: { task: string; min: number; max: number; model: string }
}

/** One lesson of the VOA Let's Learn English – Level 1 course. */
export interface Voa {
  n: number
  title: string
  url: string
  audio: string
  video: string
  speaking: string
  pronunciation: string
  /** An empty `who` is a scene annotation. */
  lines: [who: string, text: string][]
  notes: [word: string, meaning: string][]
}

/** A sentence frame and its word substitutions; each substitution becomes its own practice card. */
export interface Frame { en: string; vi: string; slots: [en: string, vi: string][] }
/** Listening question: read `say`, ask `ask`, the right answer written first. */
type Listen = [say: string, ask: string, right: string, wrong1: string, wrong2: string]

export interface Lesson {
  id: string
  stage: Stage
  cat: Category
  title: string
  minutes: number
  /** Vietnamese explanation; text between **two asterisks** is printed bold. */
  notes?: string[]
  timeline?: Timeline[]
  rows?: Row[]
  /** letters: listen and pick the letters; numbers: digits ↔ words; pairs: meaning ↔ English. */
  rowQuiz?: 'letters' | 'numbers' | 'pairs'
  examples?: [en: string, vi: string][]
  mistakes?: [wrong: string, right: string][]
  words?: Word[]
  families?: Family[]
  choices?: Choice[]
  /** Fill in the blank; several correct answers are separated by "|". */
  fills?: [stem: string, answer: string][]
  /** Arrange words into a sentence. */
  orders?: string[]
  unit?: Practical
  voa?: Voa
  /** What you can do after finishing this chapter. */
  goal?: string
  frames?: Frame[]
  listens?: Listen[]
  reading?: { text: string; check: Choice[] }
  /** Speaking question in the part 1 style. */
  talk?: [question: string, sample: string][]
  writing?: { task: string; min: number; max: number; model: string }
  /** A chapter whose questions are computed from the real date. */
  gen?: 'date'
}

const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

export const rows = (text: string): Row[] => lines(text).map((line) => {
  const [label = '', say = '', note = ''] = line.split('|')
  return { label, say: say || label, note }
})

export const words = (text: string): Word[] => lines(text).map((line) => {
  const [emoji = '', en = '', vi = '', ex = ''] = line.split('|')
  return { emoji, en, vi, ex }
})

/** emoji|root|meaning|v create;n creation|Sentence with ___.=answer */
export const families = (text: string): Family[] => lines(text).map((line) => {
  const [emoji = '', base = '', vi = '', forms = '', gap = ''] = line.split('|')
  const [sentence = '', answer = ''] = gap.split('=')
  return {
    emoji, base, vi,
    forms: forms.split(';').map((f) => {
      const [pos = '', ...word] = f.trim().split(' ')
      return { pos, word: word.join(' ') }
    }),
    gap: { sentence, answer }
  }
})

export const pairs = (text: string): [string, string][] => lines(text).map((line) => {
  const [a = '', b = ''] = line.split('|')
  return [a, b]
})

export const fills = (text: string): [string, string][] => lines(text).map((line) => {
  const at = line.lastIndexOf('=')
  return [line.slice(0, at), line.slice(at + 1)]
})

export const choices = (text: string): Choice[] => lines(text).map((line) => line.split('|') as unknown as Choice)

interface UnitSpec {
  phrases: string
  patterns: string
  model: string
  dialogue: string
  check: string
  choices: string
  fills: string
  orders: string[]
  talk: string
  writing: [task: string, min: number, max: number, model: string]
}

export function unit(id: string, stage: Stage, emoji: string, title: string, voa: number[], spec: UnitSpec): Lesson {
  const [task, min, max, model] = spec.writing
  return {
    id, stage, cat: 'unit', title, minutes: 30,
    choices: choices(spec.choices),
    fills: fills(spec.fills),
    orders: spec.orders,
    unit: {
      emoji, voa,
      phrases: pairs(spec.phrases),
      patterns: lines(spec.patterns).map((line) => {
        const [frame = '', vi = '', options = ''] = line.split('|')
        return { frame, vi, options: options.split(';') }
      }),
      model: pairs(spec.model),
      dialogue: pairs(spec.dialogue),
      check: choices(spec.check),
      talk: pairs(spec.talk),
      writing: { task, min, max, model }
    }
  }
}

interface ChapterSpec {
  goal: string
  notes: string[]
  /** emoji|word|meaning|example sentence */
  words: string
  /** frame with ___|meaning with ___|word=meaning;word=meaning */
  frames: string
  examples: string
  choices: string
  fills: string
  orders: string[]
  /** sentence to read|question|correct|wrong|wrong */
  listens: string
  reading: [text: string, check: string]
  talk: string
  writing: [task: string, min: number, max: number, model: string]
  gen?: 'date'
}

const frames = (text: string): Frame[] => lines(text).map((line) => {
  const [en = '', vi = '', slots = ''] = line.split('|')
  return { en, vi, slots: slots.split(';').map((s) => { const [a = '', b = ''] = s.split('='); return [a, b] }) }
})

/** A practice chapter: words, swappable sentence frames, examples, listening, reading, speaking, writing. */
export function chapter(id: string, stage: Stage, cat: Category, title: string, spec: ChapterSpec): Lesson {
  const [task, min, max, model] = spec.writing
  return {
    id, stage, cat, title, minutes: 25,
    goal: spec.goal, notes: spec.notes, gen: spec.gen,
    words: words(spec.words),
    frames: frames(spec.frames),
    examples: pairs(spec.examples),
    choices: choices(spec.choices),
    fills: fills(spec.fills),
    orders: spec.orders,
    listens: lines(spec.listens).map((line) => line.split('|') as unknown as Listen),
    reading: { text: spec.reading[0], check: choices(spec.reading[1]) },
    talk: pairs(spec.talk),
    writing: { task, min, max, model }
  }
}
