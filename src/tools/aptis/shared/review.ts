/** Luật của buổi ôn: học càng nhiều thì đề càng dài, càng khó; hôm nay kiểm bài nào. */
import type { Material, ReviewInput, ReviewItem } from './api'
import { lessonById } from './content'
import { isVocab } from './drill'
import { dueCards, INTERVALS, weakCards, type Progress } from './progress'
import { aiQuestion, describe, formsOf, hasCard, shuffle, type Question, type Rng } from './quiz'

/** Giây suy nghĩ mỗi câu, và giây thêm sau khi được gợi ý. */
export const THINK_SECONDS = 30
export const EXTRA_SECONDS = 10
/** Trần của cả buổi ôn. */
export const MAX_MINUTES = 30
/** Phút làm bài cho một câu (đọc, trả lời, nghe Globe nhận xét), không tính lúc ngồi suy nghĩ. */
const MINUTES_PER_QUESTION = 0.33
/** Phần câu nói tối đa trong đề. */
const SPEAK_SHARE = 0.1

export interface Tier {
  level: number
  name: string
  /** Số câu cả đề. */
  size: number
  /** Trong đó số câu nhờ AI soạn mới. */
  ai: number
  /** Tỉ lệ câu dựng trên máy phải tự viết hoặc nói ngay từ lượt đầu. */
  hardRate: number
  /** Số bài được chọn để kiểm. */
  topics: number
  /** Mô tả độ khó gửi cho AI. */
  brief: string
  /** Điểm tiến độ cần có để lên cấp này. */
  from: number
}

export const TIERS: Tier[] = [
  { level: 1, from: 0, name: 'Khởi động', size: 46, ai: 10, hardRate: 0.15, topics: 3, brief: 'A1 rất dễ: câu 3-7 từ, hỏi thẳng, gần giống mẫu đã học' },
  { level: 2, from: 4, name: 'Dễ thở', size: 55, ai: 12, hardRate: 0.3, topics: 4, brief: 'A1: câu ngắn, thay từ trong mẫu đã học sang tình huống mới' },
  { level: 3, from: 10, name: 'Vừa tầm', size: 66, ai: 15, hardRate: 0.45, topics: 5, brief: 'A2: ngữ cảnh mới, phải đổi ngôi hoặc đổi thì, đoạn nghe 2 câu' },
  { level: 4, from: 22, name: 'Thử thách', size: 78, ai: 18, hardRate: 0.65, topics: 6, brief: 'A2 cao: mỗi câu kết hợp hai điều đã học, hội thoại ngắn, phương án nhiễu hợp lý, tự viết nhiều' },
  { level: 5, from: 40, name: 'Cao thủ', size: 90, ai: 20, hardRate: 0.8, topics: 8, brief: 'B1: đoạn nghe 2-3 câu cần suy luận, câu nói dài hơn, ưu tiên tự viết và nói' }
]

/** Điểm tiến độ: mỗi bài đã học 1, mỗi 20 từ 1, mỗi 3 buổi ôn 1. */
export function experience(state: Progress) {
  const words = Object.keys(state.cards).filter((c) => c.startsWith('v|')).length
  const reviews = state.history.filter((h) => h.kind === 'review').length
  return Object.keys(state.learned).length + Math.floor(words / 20) + Math.floor(reviews / 3)
}

export const tierOf = (state: Progress) => [...TIERS].reverse().find((t) => experience(state) >= t.from)!

export const estimateMinutes = (questions: number) => Math.min(MAX_MINUTES, Math.max(1, Math.ceil(questions * MINUTES_PER_QUESTION)))

/** Thẻ thuộc nhóm nào: một bài học, kho từ mới, hoặc từ vựng Core. */
export function groupOf(card: string) {
  const [kind = '', lesson = ''] = card.split('|')
  return kind === 'v' ? 'words' : kind === 'x' ? 'core' : lesson
}
export const groupTitle = (group: string) =>
  group === 'words' ? 'Từ mới đã học' : group === 'core' ? 'Từ vựng Core' : (lessonById.get(group)?.title ?? 'Bài khác')

/** Số câu ôn từ vựng đã học có trong mọi buổi ôn. */
export const WORD_REVIEW = 12

const known = (state: Progress) => Object.keys(state.cards).filter(hasCard)
export const reviewGroups = (state: Progress) => [...new Set(known(state).map(groupOf))]

/** Chọn bài kiểm hôm nay: ưu tiên bài có nhiều thẻ tới hạn hoặc hay sai, có chút ngẫu nhiên để đổi gió. */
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
    // Đủ số bài rồi thì thôi, trừ khi chúng chưa đủ thẻ cho cả đề.
    if (picked.length >= topics && cards >= size * 0.6) break
    picked.push(group.id)
    cards += group.cards
  }
  // Từ đã học thì ngày nào cũng kiểm.
  if (groups.has('words') && !picked.includes('words')) picked.push('words')
  return picked
}

const only = (state: Progress, groups: Set<string>): Progress => ({ ...state, cards: Object.fromEntries(Object.entries(state.cards).filter(([c]) => groups.has(groupOf(c)))) })

/** Những điều đã học thuộc các bài được chọn, gửi cho AI soạn câu mới. */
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

/** Số câu tối đa một vòng ôn; hết vòng thì nghỉ lấy hơi. */
export const ROUND_SIZE = 12

/** Cắt mỗi kiểu câu thành vài vòng ngắn rồi xen kẽ nhau, để không phải làm một kiểu quá lâu. */
export function arrange(questions: Question[]): { questions: Question[]; rounds: number[] } {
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

/** Vài câu ghép cặp xen vào cho đổi tay, thế chỗ mấy câu trắc nghiệm. */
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
  /** Mọi bài đang nằm trong sổ ôn. */
  learned: string[]
  /** Bài thật sự có câu trong đề hôm nay. */
  focus: string[]
  parts: [Part, number][]
  /** Vị trí câu mở đầu mỗi vòng. */
  rounds: number[]
  minutes: number
}

/** Xen từ vựng và câu theo tỉ lệ một-một, mỗi bên vẫn giữ thứ tự ưu tiên. */
function balance(cards: string[]) {
  const vocab = cards.filter(isVocab)
  const other = cards.filter((c) => !isVocab(c))
  const out: string[] = []
  for (let i = 0; i < Math.max(vocab.length, other.length); i++) out.push(...[vocab[i], other[i]].filter((c) => c !== undefined))
  return out
}

/** Phần đề dành cho thẻ khác nhau; phần còn lại là hỏi lại chính những thẻ đó bằng cách khác. */
const DISTINCT_SHARE = 0.65

/**
 * Câu dựng trên máy: chọn thẻ (tới hạn và hay sai trước), hỏi một lượt rồi quay lại hỏi tiếp bằng
 * cách khác, khó hơn, để cùng một từ, một câu được nhắc nhiều lần trong buổi.
 */
export function drillReview(state: Progress, today: string, need: number, hardRate: number, rng: Rng = Math.random): Question[] {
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
  // Thẻ chỉ có một cách hỏi thì lấy thêm thẻ khác cho đủ đề.
  pool.slice(core).forEach((c) => ask(c, false))
  for (let round = 0; round < 2; round++) shuffle(pool, rng).forEach((c) => ask(c, true))
  return out
}

/** Đề hôm nay: câu AI mới soạn cộng câu dựng trên máy của cùng những bài đó, xếp theo từng phần. */
export function buildReview(state: Progress, today: string, items: ReviewItem[], rng: Rng = Math.random): ReviewPlan {
  const tier = tierOf(state)
  const fresh = items.filter((i) => !i.card || i.card in state.cards).slice(0, tier.ai)
  const groups = new Set(reviewFocus(state, today, rng))
  fresh.forEach((i) => i.card && groups.add(groupOf(i.card)))
  const need = tier.size - fresh.length
  const words = drillReview(only(state, new Set(['words'])), today, Math.min(WORD_REVIEW, need), tier.hardRate, rng)
  const rest = new Set([...groups].filter((g) => g !== 'words'))
  const local = [...words, ...drillReview(only(state, rest), today, need - words.length, tier.hardRate, rng)]
  // Bài được chọn ít thẻ quá thì lấy thêm từ phần còn lại.
  if (local.length < need) local.push(...drillReview(only(state, new Set(reviewGroups(state).filter((g) => !groups.has(g)))), today, need - local.length, tier.hardRate, rng))
  // Sổ ôn chỉ có từ thì cả đề là từ.
  if (local.length < need) {
    const seen = new Set(local.flatMap((q) => (q.kind === 'match' ? [] : `${q.kind}|${q.say ?? ''}|${q.prompt}`)))
    local.push(...drillReview(only(state, new Set(['words'])), today, need, tier.hardRate, rng).filter((q) => q.kind !== 'match' && !seen.has(`${q.kind}|${q.say ?? ''}|${q.prompt}`)).slice(0, need - local.length))
  }
  const pool = Object.keys(only(state, groups).cards).filter(hasCard)
  const match = games(pool, need > 20 ? 2 : 0, rng)
  const mixed = shuffle([...local, ...fresh.map((i) => aiQuestion(i, rng))], rng)
  // Bỏ bớt câu trắc nghiệm dựng trên máy để đề không dài thêm.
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
