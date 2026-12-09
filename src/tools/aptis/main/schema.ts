import { z } from 'zod'
import { SKILLS, type Skill } from '../shared/progress'

const text = z.string().max(400)
const count = z.number().int().min(0)
const kind = z.enum(['review', 'practice', 'exam', 'words', 'talk'])
const skill = z.enum(Object.keys(SKILLS) as [Skill, ...Skill[]])
const draft = z.string().max(4000)
const level = z.string().max(20).optional()

export const progressSchema = z.object({
  learned: z.record(text, text),
  cards: z.record(text, z.object({ box: count, due: text, wrong: count.optional() })),
  days: z.record(text, z.object({
    lessons: z.array(text), minutes: count, answers: count, correct: count,
    words: count.optional(), reviewed: z.boolean().optional(), daily: z.array(text).optional(),
    skills: z.partialRecord(skill, z.tuple([count, count])).optional()
  })),
  // The old data has "daily" and "placement" types: convert them to practice instead of breaking all the data.
  history: z.array(z.object({ date: text, kind: kind.catch('practice'), label: text, correct: count, total: count, level })),
  drafts: z.record(text, draft),
  parts: z.record(text, z.array(text)),
  scores: z.record(text, z.record(text, z.tuple([count, count]))),
  session: z.object({ date: text, chapters: z.array(text), round: count }).nullable(),
  steps: z.record(text, count).optional()
})

export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('lesson'), id: text, done: z.boolean(), cards: z.array(text).max(600), minutes: count.max(600) }),
  z.object({ type: z.literal('words'), cards: z.array(text).max(100), review: z.boolean().optional() }),
  z.object({ type: z.literal('session') }),
  z.object({ type: z.literal('step'), id: text, at: count.max(200) }),
  z.object({ type: z.literal('part'), id: text, part: text, correct: count.max(600).optional(), total: count.max(600).optional() }),
  z.object({ type: z.literal('answer'), results: z.array(z.object({ card: text, correct: z.boolean(), skill })).max(200) }),
  z.object({ type: z.literal('finish'), kind, label: text, correct: count, total: count, level }),
  z.object({ type: z.literal('draft'), id: text, text: draft }),
  z.object({ type: z.literal('reset') })
])
