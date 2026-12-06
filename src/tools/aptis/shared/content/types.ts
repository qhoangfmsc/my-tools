export const STAGES = [
  { id: 'start', label: 'Nền tảng', hint: 'Chữ cái, số, ngày giờ, câu chào' },
  { id: 'a1', label: 'A1', hint: 'Câu cơ bản, hiện tại đơn và tiếp diễn' },
  { id: 'a2', label: 'A2', hint: 'Quá khứ, tương lai, so sánh, giao tiếp hằng ngày' },
  { id: 'b1', label: 'B1', hint: 'Hoàn thành, điều kiện, bị động, viết và nói Aptis' },
  { id: 'b2', label: 'B2', hint: 'Cấu trúc nâng cao, từ học thuật, lập luận' }
] as const
export type Stage = (typeof STAGES)[number]['id']

export const CATEGORIES = {
  unit: 'Thực hành',
  course: 'Giáo trình VOA',
  basic: 'Cơ bản',
  grammar: 'Ngữ pháp',
  vocab: 'Từ vựng',
  family: 'Họ từ',
  talk: 'Giao tiếp',
  writing: 'Viết & học thuật',
  exam: 'Chiến thuật thi'
} as const
export type Category = keyof typeof CATEGORIES

/** Câu trắc nghiệm 3 lựa chọn như Aptis; đáp án đúng luôn viết đầu, lúc hiện mới xáo trộn. */
export type Choice = [stem: string, right: string, wrong1: string, wrong2: string, why?: string]

/** Một dòng bấm nghe được: chữ hiện ra, chữ đọc lên, nghĩa hoặc cách đọc. */
export interface Row { label: string; say: string; note: string }

export interface Word { emoji: string; en: string; vi: string; ex: string }

export interface Family {
  emoji: string
  base: string
  vi: string
  forms: { pos: string; word: string }[]
  gap: { sentence: string; answer: string }
}

/** Trục thời gian vẽ cho các thì: quá khứ bên trái, "bây giờ" ở 50, tương lai bên phải. */
export interface Timeline { label: string; points?: number[]; span?: [number, number]; wave?: boolean }

/** Bài thực hành theo tình huống: nghe mẫu, thuộc câu, thay từ, nói, viết. */
export interface Practical {
  emoji: string
  /** Số bài VOA cùng chủ đề. */
  voa: number[]
  phrases: [en: string, vi: string][]
  patterns: { frame: string; vi: string; options: string[] }[]
  model: [en: string, vi: string][]
  dialogue: [who: string, text: string][]
  /** Câu hỏi hiểu bài hội thoại. */
  check: Choice[]
  talk: [question: string, sample: string][]
  writing: { task: string; min: number; max: number; model: string }
}

/** Một bài của giáo trình VOA Let's Learn English – Level 1. */
export interface Voa {
  n: number
  title: string
  url: string
  audio: string
  video: string
  speaking: string
  pronunciation: string
  /** `who` rỗng là lời chú thích cảnh. */
  lines: [who: string, text: string][]
  notes: [word: string, meaning: string][]
}

/** Một khung câu và các cách thay từ; mỗi cách thay thành một thẻ luyện riêng. */
export interface Frame { en: string; vi: string; slots: [en: string, vi: string][] }
/** Câu nghe: đọc `say`, hỏi `ask`, đáp án đúng viết đầu. */
export type Listen = [say: string, ask: string, right: string, wrong1: string, wrong2: string]

export interface Lesson {
  id: string
  stage: Stage
  cat: Category
  title: string
  minutes: number
  /** Giải thích tiếng Việt; chữ giữa **hai sao** được in đậm. */
  notes?: string[]
  timeline?: Timeline[]
  rows?: Row[]
  /** letters: nghe chọn chữ; numbers: số ↔ chữ; pairs: nghĩa ↔ tiếng Anh. */
  rowQuiz?: 'letters' | 'numbers' | 'pairs'
  examples?: [en: string, vi: string][]
  mistakes?: [wrong: string, right: string][]
  words?: Word[]
  families?: Family[]
  choices?: Choice[]
  /** Điền từ; nhiều đáp án đúng cách nhau bằng "|". */
  fills?: [stem: string, answer: string][]
  /** Xếp từ thành câu. */
  orders?: string[]
  unit?: Practical
  voa?: Voa
  /** Học xong chương này làm được gì. */
  goal?: string
  frames?: Frame[]
  listens?: Listen[]
  reading?: { text: string; check: Choice[] }
  /** Câu hỏi nói kiểu part 1. */
  talk?: [question: string, sample: string][]
  writing?: { task: string; min: number; max: number; model: string }
  /** Chương cần câu hỏi tính theo ngày thật. */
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

/** emoji|gốc|nghĩa|v create;n creation|Câu có ___.=đáp án */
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
  /** emoji|từ|nghĩa|câu ví dụ */
  words: string
  /** khung có ___|nghĩa có ___|từ=nghĩa;từ=nghĩa */
  frames: string
  examples: string
  choices: string
  fills: string
  orders: string[]
  /** câu đọc|câu hỏi|đúng|sai|sai */
  listens: string
  reading: [text: string, check: string]
  talk: string
  writing: [task: string, min: number, max: number, model: string]
  gen?: 'date'
}

export const frames = (text: string): Frame[] => lines(text).map((line) => {
  const [en = '', vi = '', slots = ''] = line.split('|')
  return { en, vi, slots: slots.split(';').map((s) => { const [a = '', b = ''] = s.split('='); return [a, b] }) }
})

/** Một chương thực hành: từ, khung câu thay được, ví dụ, nghe, đọc, nói, viết. */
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
