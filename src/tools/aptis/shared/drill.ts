/** Phần luyện của một chương: mỗi từ, mỗi câu được hỏi đi hỏi lại bằng cách ngày càng khó. */
import type { Material } from './api'
import type { Lesson } from './content'
import { dateKey } from './progress'
import { cardsOf, describe, formsOf, lessonPractice, matchQuestion, shuffle, type Question, type Rng } from './quiz'
import { lessonWords } from './vocab'
import { wordCard } from './words'
import { guideMinutes } from './guide'

export const isVocab = (card: string) => /^[wvyfnr]\|/.test(card)
export const isSentence = (card: string) => /^[eksmdph]\|/.test(card)

/** Mọi thẻ luyện của chương, gồm cả từ thông dụng rút ra từ bài. */
export const chapterCards = (lesson: Lesson) => [...cardsOf(lesson), ...lessonWords(lesson).map((w) => wordCard(w.w))]

const same = (a: Question, b: Question) => a.kind === b.kind && a.prompt === b.prompt && a.say === b.say

/**
 * Hỏi `cards` đủ `rounds` lượt. Hết lượt này mới sang lượt sau nên mỗi thẻ được lặp lại cách quãng;
 * lượt sau dùng dạng khó hơn. Câu nói bị giới hạn để buổi học không vướng micro quá nhiều.
 */
export function repeat(cards: string[], rounds: number, rng: Rng = Math.random, speakLimit = 4): Question[] {
  const forms = new Map(cards.map((c) => [c, formsOf(c, rng)]))
  const used = new Map<string, Question[]>()
  const out: Question[] = []
  let speaking = 0
  for (let round = 0; round < rounds; round++) {
    for (const card of shuffle(cards, rng)) {
      const all = forms.get(card)!
      const before = used.get(card) ?? []
      const fresh = all.filter((q) => !before.some((b) => same(b, q)) && (q.kind !== 'speak' || (round === rounds - 1 && speaking < speakLimit)))
      if (!fresh.length) continue
      // Lượt đầu lấy nhóm dễ nhất, lượt cuối lấy nhóm khó nhất còn lại.
      const at = rounds === 1 ? rng() : round / (rounds - 1)
      const span = Math.max(1, Math.ceil(fresh.length / 3))
      const from = Math.round(at * (fresh.length - span))
      const picked = fresh[from + Math.floor(rng() * span)]!
      if (picked.kind === 'speak') speaking++
      used.set(card, [...before, picked])
      out.push(picked)
    }
  }
  return out
}

export const VOCAB_CARDS = 12
export const SENTENCE_CARDS = 14
const MIXED = 14

export interface Drill { words: Question[]; sentences: Question[]; mixed: Question[] }

export function lessonDrill(lesson: Lesson, rng: Rng = Math.random, today = dateKey()): Drill {
  const all = chapterCards(lesson)
  const vocab = all.filter(isVocab)
  const sentences = all.filter(isSentence)
  const authored = all.filter((c) => /^[cio]\|/.test(c))
  // Từ mới của chương luôn có mặt; họ từ lấy thêm vài gốc.
  const roots = shuffle(vocab.filter((c) => c.startsWith('y|')), rng).slice(0, 3)
  const main = shuffle(vocab.filter((c) => !c.startsWith('y|')), rng).slice(0, vocab.length > VOCAB_CARDS + 4 ? 18 : VOCAB_CARDS + 4)
  const wordCards = [...main.slice(0, Math.max(VOCAB_CARDS - roots.length, 0)), ...roots]
  const wordSet = main.length > 16 ? main : wordCards
  const phraseCards = shuffle(sentences, rng).slice(0, SENTENCE_CARDS)
  const mixedCards = shuffle(authored, rng).slice(0, MIXED)
  const match = matchQuestion(lesson, rng)
  return {
    words: repeat(wordSet, wordSet.length > 16 ? 2 : 3, rng, 3),
    sentences: repeat(phraseCards, 2, rng, 4),
    mixed: [
      ...(lesson.gen === 'date' ? dateDrill(today, rng) : []),
      ...shuffle([...repeat(mixedCards, 1, rng, 0), ...(mixedCards.length < 6 ? lessonPractice(lesson, null, rng).filter((q) => q.kind !== 'match').slice(0, 6 - mixedCards.length) : [])], rng),
      ...(match ? [match] : [])
    ]
  }
}

export const QUICK_SIZE = 14
export const AI_COUNT = 10

/** Đổi kiểu câu liên tục cho đỡ chán: tránh ba câu cùng kiểu liền nhau, vẫn gần đúng thứ tự cũ. */
export function vary(questions: Question[]): Question[] {
  const left = [...questions]
  const out: Question[] = []
  const style = (q: Question) => `${q.kind}${q.say ? '+nghe' : ''}`
  while (left.length) {
    const [a, b] = [out.at(-1), out.at(-2)]
    const same = a && b && style(a) === style(b) ? style(a) : ''
    const at = Math.max(0, left.findIndex((q) => style(q) !== same))
    out.push(...left.splice(at, 1))
  }
  return out
}

/** Phần luyện gọn của một chương trong buổi học hằng ngày: ít thẻ, từ được hỏi lại, kết bằng trò ghép cặp. */
export function quickDrill(lesson: Lesson, rng: Rng = Math.random, today = dateKey()): Question[] {
  const all = shuffle(chapterCards(lesson), rng)
  const words = repeat(all.filter(isVocab).slice(0, 5), 2, rng, 1)
  const sentences = all.filter(isSentence).slice(0, 4)
  const rest = all.filter((c) => !isVocab(c) && !isSentence(c)).slice(0, 6)
  const practice = repeat([...sentences, ...rest], 1, rng, 1)
  const date = lesson.gen === 'date' ? dateDrill(today, rng).slice(0, 4) : []
  const half = Math.ceil(words.length / 2)
  // Hai lượt hỏi từ đứng cách nhau, ở giữa là câu.
  const out = [...words.slice(0, half), ...date, ...practice.slice(0, Math.max(0, QUICK_SIZE - words.length - date.length)), ...words.slice(half)]
  if (out.length < QUICK_SIZE) {
    const used = new Set(out.map((q) => (q.kind === 'match' ? '' : q.card)))
    out.push(...repeat(all.filter((c) => !used.has(c)).slice(0, QUICK_SIZE - out.length), 1, rng, 0))
  }
  const match = matchQuestion(lesson, rng)
  return [...vary(out), ...(match ? [match] : [])]
}

/** Trộn cuối buổi: câu AI soạn tương tự (nếu kịp) và vài thẻ của từng chương vừa học, xáo lẫn vào nhau. */
export function mixDrill(lessons: Lesson[], fresh: Question[], rng: Rng = Math.random, size = 10): Question[] {
  const ai = fresh.slice(0, 6)
  const each = Math.ceil((size - ai.length) / Math.max(1, lessons.length))
  const local = lessons.flatMap((l) => repeat(shuffle(chapterCards(l), rng).slice(0, each), 1, rng, 0))
  return vary(shuffle([...ai, ...shuffle(local, rng).slice(0, size - ai.length)], rng))
}

/** Phút cho một chương trong buổi học hằng ngày: các bước học rồi bài tập gọn ở cuối. */
export const segmentMinutes = (lesson: Lesson) => guideMinutes(lesson) + Math.round(quickDrill(lesson, () => 0.5, '2026-01-01').length * 0.22)
/** Chặng từ mới: xem 10 từ (khoảng 3 phút), rồi làm bài tập về chúng (khoảng 5 phút). */
export const WORDS_MINUTES = 8
export const MIX_MINUTES = 3
/** Cả buổi: các chương, từ mới, trộn cuối. */
export const sessionMinutes = (lessons: Lesson[], withWords: boolean) => Math.round((lessons.reduce((sum, l) => sum + segmentMinutes(l), 0) + (withWords ? WORDS_MINUTES : 0) + MIX_MINUTES) / 5) * 5

const sizes = new Map<string, number>()

/** Ước lượng khi học trọn một chương một lúc (tự học), tính theo phút. */
export function chapterMinutes(lesson: Lesson) {
  let questions = sizes.get(lesson.id)
  if (questions === undefined) {
    const d = lessonDrill(lesson, () => 0.5, '2026-01-01')
    questions = d.words.length + d.sentences.length + d.mixed.length
    sizes.set(lesson.id, questions)
  }
  const reading = lesson.voa ? 8 : guideMinutes(lesson)
  return Math.max(10, Math.round(((questions + AI_COUNT) * 0.22 + reading) / 5) * 5)
}

/** Kiến thức vừa học, gửi AI để soạn câu tương tự. */
export function practiceMaterial(lesson: Lesson, rng: Rng = Math.random, limit = 24): Material[] {
  const cards = chapterCards(lesson)
  const picked = [...shuffle(cards.filter(isSentence), rng).slice(0, limit / 2), ...shuffle(cards.filter(isVocab), rng).slice(0, limit / 2), ...shuffle(cards, rng)]
  const out = new Map<string, Material>()
  for (const card of picked) {
    if (out.size >= limit) break
    const item = describe(card)
    if (item) out.set(card, { card, en: item.en.slice(0, 400), vi: item.vi.slice(0, 400) })
  }
  return [...out.values()]
}

const WEEKDAYS: [string, string][] = [['Sunday', 'Chủ nhật'], ['Monday', 'thứ Hai'], ['Tuesday', 'thứ Ba'], ['Wednesday', 'thứ Tư'], ['Thursday', 'thứ Năm'], ['Friday', 'thứ Sáu'], ['Saturday', 'thứ Bảy']]
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth',
  'twenty-first', 'twenty-second', 'twenty-third', 'twenty-fourth', 'twenty-fifth', 'twenty-sixth', 'twenty-seventh', 'twenty-eighth', 'twenty-ninth', 'thirtieth', 'thirty-first']
export const suffixed = (day: number) => `${day}${day % 100 >= 11 && day % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][day % 10] ?? 'th'}`

/** Mọi cách viết chấp nhận được của một ngày. */
export function dateForms(day: number, month: number): string[] {
  const m = MONTHS[month]!
  const days = [String(day), suffixed(day), ORDINALS[day - 1]!]
  return days.flatMap((d) => [`${d} ${m}`, `${m} ${d}`, `${d} of ${m}`, `the ${d} of ${m}`, `${m} the ${d}`])
}

/** Câu hỏi theo ngày thật: hôm nay là gì, viết ngày hôm nay, đọc một ngày bất kỳ. */
export function dateDrill(today: string, rng: Rng = Math.random): Question[] {
  const [y = 2026, m = 1, d = 1] = today.split('-').map(Number)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  const [name] = WEEKDAYS[weekday]!
  const month = MONTHS[m - 1]!
  const spoken = `the ${ORDINALS[d - 1]} of ${month}`
  const shown = `${d}/${m}/${y}`
  const days = WEEKDAYS.map((w) => w[0])
  const pickThree = (right: string, others: string[]) => shuffle([right, ...shuffle(others.filter((o) => o !== right), rng).slice(0, 2)], rng)
  const base = { card: '', seconds: 45, skill: 'talk' as const }
  const random = () => {
    const monthIndex = Math.floor(rng() * 12)
    const day = 1 + Math.floor(rng() * 28)
    return { day, monthIndex, say: `the ${ORDINALS[day - 1]} of ${MONTHS[monthIndex]}`, short: `${day}/${monthIndex + 1}` }
  }
  const dates = Array.from({ length: 6 }, random)
  const read: Question[] = dates.slice(0, 3).map((x) => ({
    ...base, kind: 'choice', big: x.short, prompt: 'Đọc ngày này thế nào? (ngày/tháng)', answer: x.say,
    options: pickThree(x.say, [...dates.map((o) => o.say), `the ${ORDINALS[(x.day % 28)]} of ${MONTHS[x.monthIndex]}`, `the ${ORDINALS[x.day - 1]} of ${MONTHS[(x.monthIndex + 1) % 12]}`])
  }))
  const write: Question[] = dates.slice(3, 5).map((x) => ({ ...base, kind: 'type', big: x.short, prompt: 'Viết ngày này bằng tiếng Anh (ngày/tháng)', accept: [`${suffixed(x.day)} ${MONTHS[x.monthIndex]}`, ...dateForms(x.day, x.monthIndex)], why: x.say }))
  const last = dates[5]!
  return [
    { ...base, kind: 'choice', big: shown, prompt: 'Hôm nay là thứ mấy?', options: pickThree(name, days), answer: name, why: `Today is ${name}.` },
    { ...base, kind: 'type', big: shown, prompt: 'Gõ thứ của hôm nay bằng tiếng Anh', accept: [name], why: `Today is ${name}.` },
    { ...base, kind: 'type', big: shown, prompt: 'Gõ tên tháng này bằng tiếng Anh', accept: [month] },
    { ...base, kind: 'type', big: shown, prompt: 'Viết ngày và tháng hôm nay (ví dụ: 5th May)', accept: [`${suffixed(d)} ${month}`, ...dateForms(d, m - 1)], why: spoken },
    { ...base, kind: 'speak', prompt: 'Nói cả câu: hôm nay là thứ mấy, ngày mấy', target: `Today is ${name}, ${spoken}.`, skill: 'speaking' },
    ...read, ...write,
    { ...base, kind: 'type', say: last.say, prompt: 'Nghe rồi gõ dạng số ngày/tháng', accept: [last.short, `${String(last.day).padStart(2, '0')}/${String(last.monthIndex + 1).padStart(2, '0')}`], why: last.say, skill: 'listening' }
  ]
}
