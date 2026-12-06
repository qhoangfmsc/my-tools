import { BASICS } from './basics'
import { CHAPTERS_A } from './chapters-a'
import { CHAPTERS_B } from './chapters-b'
import { COURSE } from './course'
import data from '../data/words.json'
import { FAMILIES } from './families'
import { FOUNDATION } from './foundation'
import { GRAMMAR_A } from './grammar-a'
import { GRAMMAR_B } from './grammar-b'
import { STRATEGY, TALK, WRITING } from './skills'
import { STAGES, type Category, type Lesson } from './types'
import { UNITS_A } from './units-a'
import { UNITS_B } from './units-b'
import { VOCAB } from './vocab'

export * from './course'
export * from './exam'
export * from './types'

const ALL = [...FOUNDATION, ...BASICS, ...CHAPTERS_A, ...CHAPTERS_B, ...GRAMMAR_A, ...GRAMMAR_B, ...VOCAB, ...FAMILIES, ...TALK, ...WRITING, ...STRATEGY]
const ROTATION: Category[] = ['basic', 'grammar', 'vocab', 'talk', 'family', 'writing', 'exam']

/** Bài nền tảng, ngữ pháp, từ vựng: đi theo cấp độ; trong một cấp thì xen kẽ các loại. */
export const CORE: Lesson[] = STAGES.flatMap(({ id }) => {
  const queues = ROTATION.map((cat) => ALL.filter((l) => l.stage === id && l.cat === cat))
  const ordered: Lesson[] = []
  while (queues.some((q) => q.length)) {
    for (const queue of queues) {
      const next = queue.shift()
      if (next) ordered.push(next)
    }
  }
  return ordered
})

export const UNITS: Lesson[] = [...UNITS_A, ...UNITS_B]

/** Lộ trình duy nhất: lần lượt một bài thực hành, một bài giáo trình VOA, một bài nền tảng/ngữ pháp. */
export const LESSONS: Lesson[] = (() => {
  const queues = [[...UNITS], [...COURSE], [...CORE]]
  const path: Lesson[] = []
  while (queues.some((q) => q.length)) {
    for (const queue of queues) {
      const next = queue.shift()
      if (next) path.push(next)
    }
  }
  return path
})()

/** Số họ từ trong kho: họ soạn tay cùng họ lọc từ MorphyNet. */
export const FAMILIES_COUNT = new Set([
  ...FAMILIES.flatMap((l) => (l.families ?? []).map((f) => f.base)),
  ...(data as { m?: unknown[][] }[]).flatMap((w) => (w.m ? [String(w.m[0]![0])] : []))
]).size

export const lessonById = new Map(LESSONS.map((l) => [l.id, l]))
