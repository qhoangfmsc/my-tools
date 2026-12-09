/** Rules of the review session: the more you have learned the longer and harder the set; which lessons to check today. */
import type { Material, ReviewInput, ReviewItem } from './api'
import { lessonById } from './content'
import { isVocab } from './drill'
import { dueCards, INTERVALS, weakCards, type Progress } from './progress'
import { aiQuestion, describe, formsOf, hasCard, shuffle, type Question, type Rng } from './quiz'

/** Thinking seconds per question, and extra seconds after being given a hint. */
export const THINK_SECONDS = 30
export const EXTRA_SECONDS = 10
/** Cap on the whole review session. */
export const MAX_MINUTES = 30
/** Minutes of work for one question (read, answer, hear Globe's feedback), not counting thinking time. */
const MINUTES_PER_QUESTION = 0.33
/** Maximum share of speaking questions in the set. */
const SPEAK_SHARE = 0.1

export interface Tier {
  level: number
  name: string
  /** Number of questions in the whole set. */
  size: number
  /** Of which the number of newly AI-written questions. */
  ai: number
  /** Share of machine-built questions that must be typed or spoken from the first round. */
  hardRate: number
  /** Number of lessons chosen for checking. */
  topics: number
  /** Difficulty description sent to the AI. */
  brief: string
  /** Progress points needed to reach this level. */
  from: number
}

export const TIERS: Tier[] = [
  { level: 1, from: 0, name: 'Khởi động', size: 46, ai: 10, hardRate: 0.15, topics: 3, brief: 'A1 rất dễ: câu 3-7 từ, hỏi thẳng, gần giống mẫu đã học' },
  { level: 2, from: 4, name: 'Dễ thở', size: 55, ai: 12, hardRate: 0.3, topics: 4, brief: 'A1: câu ngắn, thay từ trong mẫu đã học sang tình huống mới' },
  { level: 3, from: 10, name: 'Vừa tầm', size: 66, ai: 15, hardRate: 0.45, topics: 5, brief: 'A2: ngữ cảnh mới, phải đổi ngôi hoặc đổi thì, đoạn nghe 2 câu' },
  { level: 4, from: 22, name: 'Thử thách', size: 78, ai: 18, hardRate: 0.65, topics: 6, brief: 'A2 cao: mỗi câu kết hợp hai điều đã học, hội thoại ngắn, phương án nhiễu hợp lý, tự viết nhiều' },
  { level: 5, from: 40, name: 'Cao thủ', size: 90, ai: 20, hardRate: 0.8, topics: 8, brief: 'B1: đoạn nghe 2-3 câu cần suy luận, câu nói dài hơn, ưu tiên tự viết và nói' }
]

/** Progress points: 1 per lesson learned, 1 per 20 words, 1 per 3 review sessions. */
export function experience(state: Progress) {
  const words = Object.keys(state.cards).filter((c) => c.startsWith('v|')).length
  const reviews = state.history.filter((h) => h.kind === 'review').length
  return Object.keys(state.learned).length + Math.floor(words / 20) + Math.floor(reviews / 3)
}

export const tierOf = (state: Progress) => [...TIERS].reverse().find((t) => experience(state) >= t.from)!

export const estimateMinutes = (questions: number) => Math.min(MAX_MINUTES, Math.max(1, Math.ceil(questions * MINUTES_PER_QUESTION)))

/** Which group a card belongs to: a lesson, the new-word store, or Core vocabulary. */
export function groupOf(card: string) {
  const [kind = '', lesson = ''] = card.split('|')
  return kind === 'v' ? 'words' : kind === 'x' ? 'core' : lesson
}
const groupTitle = (group: string) =>
  group === 'words' ? 'Từ mới đã học' : group === 'core' ? 'Từ vựng Core' : (lessonById.get(group)?.title ?? 'Bài khác')

/** Number of learned-vocabulary review questions present in every review session. */
const WORD_REVIEW = 12

const known = (state: Progress) => Object.keys(state.cards).filter(hasCard)
const reviewGroups = (state: Progress) => [...new Set(known(state).map(groupOf))]

/** Picks the lessons to check today: prefers lessons with many due or often-wrong cards, with a little randomness for variety. */
export function reviewFocus(state: Progress, today: string, rng: Rng = Math.random): string[] {
  const { topics, size } = tierOf(state)
  const due = new Set(dueCards(state, today))
  const groups = new Map<string, { cards: number; weight: number }>()
  for (const card of known(state)) {
    const group = groups.get(groupOf(card)) ?? { cards: 0, weight: 1 }
    const { wrong = 0, box } = state.cards[card]!
    group.cards++
    group.weight += (due.has(card) ? 1 : 0) + (box < INTERVALS.length - 2 ? wrong * 3 : 0)
    groups.set(groupOf(card), group)
  }
  const ranked = [...groups].map(([id, g]) => ({ id, ...g, score: g.weight * (0.4 + rng()) })).sort((a, b) => b.score - a.score)
  const picked: string[] = []
  let cards = 0
  for (const group of ranked) {
    // Once there are enough lessons stop, unless they lack enough cards for the whole set.
    if (picked.length >= topics && cards >= size * 0.6) break
    picked.push(group.id)
    cards += group.cards
  }
  // Learned words are checked every day.
  if (groups.has('words') && !picked.includes('words')) picked.push('words')
  return picked
}

const only = (state: Progress, groups: Set<string>): Progress => ({ ...state, cards: Object.fromEntries(Object.entries(state.cards).filter(([c]) => groups.has(groupOf(c)))) })

/** What was learned belonging to the chosen lessons, sent to the AI to write new questions. */
export function reviewMaterial(state: Progress, today: string, rng: Rng = Math.random): Material[] {
  const scoped = only(state, new Set(reviewFocus(state, today, rng)))
  const limit = Math.min(40, tierOf(state).ai + 16)
  const due = shuffle(dueCards(scoped, today), rng).slice(0, limit / 2)
  const weak = Object.keys(scoped.cards).filter((c) => scoped.cards[c]!.wrong)
  const out = new Map<string, Material>()
  for (const card of [...due, ...shuffle(weak, rng).slice(0, 6), ...shuffle(Object.keys(scoped.cards), rng)]) {
    if (out.size >= limit) break
    const item = describe(card)
    if (item) out.set(card, { card, ...item })
  }
  return [...out.values()]
}

export function reviewRequest(state: Progress, today: string, rng: Rng = Math.random): ReviewInput | null {
  const material = reviewMaterial(state, today, rng)
  const { ai, brief } = tierOf(state)
  return material.length ? { material, count: ai, level: brief } : null
}

export const PARTS = { choice: 'trắc nghiệm', listen: 'nghe', write: 'viết', speak: 'nói' } as const
export type Part = keyof typeof PARTS
export const partOf = (q: Question): Part => (q.kind === 'speak' ? 'speak' : q.say ? 'listen' : q.kind === 'type' || q.kind === 'order' ? 'write' : 'choice')

/** Maximum questions in one review round; after a round, take a breath. */
export const ROUND_SIZE = 12

/** Cuts each question type into a few short rounds and interleaves them, so one type is not done for too long. */
function arrange(questions: Question[]): { questions: Question[]; rounds: number[] } {
  const piles = (Object.keys(PARTS) as Part[]).map((part) => {
    const mine = questions.filter((q) => partOf(q) === part)
    const count = Math.ceil(mine.length / ROUND_SIZE)
    return Array.from({ length: count }, (_, i) => mine.slice(Math.round((i * mine.length) / count), Math.round(((i + 1) * mine.length) / count)))
  })
  const rounds: number[] = []
  const out: Question[] = []
  for (let i = 0; piles.some((p) => i < p.length); i++) {
    for (const pile of piles) {
      if (!pile[i]) continue
      rounds.push(out.length)
      out.push(...pile[i]!)
    }
  }
  return { questions: out, rounds }
}

/** A few matching questions slipped in for a change of hand, replacing some multiple-choice ones. */
function games(cards: string[], count: number, rng: Rng): Question[] {
  const seen = new Set<string>()
  const pairs = shuffle(cards.filter((c) => /^[wv]\|/.test(c)), rng).flatMap((card) => {
    const item = describe(card)
    if (!item || item.en.length > 24 || item.vi.length > 30 || seen.has(item.en) || seen.has(item.vi)) return []
    seen.add(item.en).add(item.vi)
    return [{ card, left: item.en, right: item.vi }]
  })
  return Array.from({ length: Math.min(count, Math.floor(pairs.length / 5)) }, (_, i) => ({ kind: 'match', prompt: 'Ghép từ với nghĩa', pairs: pairs.slice(i * 5, i * 5 + 5), seconds: 60 }))
}

export interface ReviewPlan {
  tier: Tier
  questions: Question[]
  /** Every lesson present in the review book. */
  learned: string[]
  /** Lessons that really have a question in today's set. */
  focus: string[]
  parts: [Part, number][]
  /** Position of the opening question of each round. */
  rounds: number[]
  minutes: number
}

/** Interleaves words and sentences one-to-one, each side keeping its priority order. */
function balance(cards: string[]) {
  const vocab = cards.filter(isVocab)
  const other = cards.filter((c) => !isVocab(c))
  const out: string[] = []
  for (let i = 0; i < Math.max(vocab.length, other.length); i++) out.push(...[vocab[i], other[i]].filter((c) => c !== undefined))
  return out
}

/** The part of the set reserved for distinct cards; the rest re-asks those same cards in another way. */
const DISTINCT_SHARE = 0.65

/**
 * Machine-built questions: choose cards (due and often-wrong first), ask one round then come back and ask again in
 * another, harder way, so the same word or sentence is reminded several times in a session.
 */
function drillReview(state: Progress, today: string, need: number, hardRate: number, rng: Rng = Math.random): Question[] {
  if (need <= 0) return []
  const all = known(state)
  const due = dueCards(state, today).filter(hasCard)
  const weak = shuffle(weakCards(state).filter(hasCard), rng)
  const pool = balance([...new Set([...weak.slice(0, 10), ...due, ...shuffle(all, rng)])])
  const core = Math.ceil(need * DISTINCT_SHARE)
  const forms = new Map<string, Question[]>()
  const asked = new Map<string, Set<string>>()
  const key = (q: Question) => `${q.kind}|${q.say ?? ''}|${q.prompt}`
  const out: Question[] = []
  let speaking = 0
  const ask = (card: string, again: boolean) => {
    if (out.length >= need) return
    if (!forms.has(card)) forms.set(card, formsOf(card, rng))
    const seen = asked.get(card) ?? new Set<string>()
    const fresh = forms.get(card)!.filter((q) => !seen.has(key(q)) && (q.kind !== 'speak' || speaking < need * SPEAK_SHARE))
    if (!fresh.length) return
    const hard = again || (state.cards[card]?.box ?? 0) >= 2 || rng() < hardRate
    const half = Math.ceil(fresh.length / 2)
    const range = hard ? fresh.slice(-half) : fresh.slice(0, half)
    const q = range[Math.floor(rng() * range.length)]!
    if (q.kind === 'speak') speaking++
    asked.set(card, seen.add(key(q)))
    out.push(q)
  }
  const chosen = pool.slice(0, core)
  chosen.forEach((c) => ask(c, false))
  shuffle(chosen, rng).forEach((c) => ask(c, true))
  // A card with only one way of asking takes extra cards to fill the set.
  pool.slice(core).forEach((c) => ask(c, false))
  for (let round = 0; round < 2; round++) shuffle(pool, rng).forEach((c) => ask(c, true))
  return out
}

/** Today's set: the newly AI-written questions plus the machine-built ones for the same lessons, arranged by part. */
export function buildReview(state: Progress, today: string, items: ReviewItem[], rng: Rng = Math.random): ReviewPlan {
  const tier = tierOf(state)
  const fresh = items.filter((i) => !i.card || i.card in state.cards).slice(0, tier.ai)
  const groups = new Set(reviewFocus(state, today, rng))
  fresh.forEach((i) => i.card && groups.add(groupOf(i.card)))
  const need = tier.size - fresh.length
  const words = drillReview(only(state, new Set(['words'])), today, Math.min(WORD_REVIEW, need), tier.hardRate, rng)
  const rest = new Set([...groups].filter((g) => g !== 'words'))
  const local = [...words, ...drillReview(only(state, rest), today, need - words.length, tier.hardRate, rng)]
  // If a chosen lesson has too few cards, take more from the rest.
  if (local.length < need) local.push(...drillReview(only(state, new Set(reviewGroups(state).filter((g) => !groups.has(g)))), today, need - local.length, tier.hardRate, rng))
  // If the review book has only words then the whole set is words.
  if (local.length < need) {
    const seen = new Set(local.flatMap((q) => (q.kind === 'match' ? [] : `${q.kind}|${q.say ?? ''}|${q.prompt}`)))
    local.push(...drillReview(only(state, new Set(['words'])), today, need, tier.hardRate, rng).filter((q) => q.kind !== 'match' && !seen.has(`${q.kind}|${q.say ?? ''}|${q.prompt}`)).slice(0, need - local.length))
  }
  const pool = Object.keys(only(state, groups).cards).filter(hasCard)
  const match = games(pool, need > 20 ? 2 : 0, rng)
  const mixed = shuffle([...local, ...fresh.map((i) => aiQuestion(i, rng))], rng)
  // Drops some machine-built multiple-choice questions so the set does not grow longer.
  for (const _ of match) {
    const at = mixed.findIndex((q) => !q.ai && partOf(q) === 'choice')
    if (at >= 0) mixed.splice(at, 1)
  }
  const order = Object.keys(PARTS) as Part[]
  const { questions, rounds } = arrange([...mixed, ...match].map((q) => ({ ...q, seconds: THINK_SECONDS })))
  const used = questions.flatMap((q) => (q.kind === 'match' || !q.card ? [] : groupOf(q.card)))
  return {
    tier, questions,
    learned: reviewGroups(state).map(groupTitle),
    focus: [...new Set(used)].map(groupTitle),
    parts: order.map((p) => [p, questions.filter((q) => partOf(q) === p).length] as [Part, number]).filter(([, n]) => n),
    rounds,
    minutes: estimateMinutes(questions.length)
  }
}
