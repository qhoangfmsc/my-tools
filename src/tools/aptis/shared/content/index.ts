import { BASICS } from './basics'
import { CHAPTERS_A } from './chapters-a'
import { CHAPTERS_B } from './chapters-b'
import { COURSE } from './course'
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

/** Foundation, grammar and vocabulary lessons: follow the levels; within a level the types alternate. */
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

/** The single path: in turn one practice lesson, one VOA course lesson, one foundation/grammar lesson. */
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



export const lessonById = new Map(LESSONS.map((l) => [l.id, l]))
