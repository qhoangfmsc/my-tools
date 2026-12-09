/** Generates questions from lesson content. Each question carries a card id to feed the spaced-repetition schedule. */
import { COLLOCATIONS, COMPLETIONS, DEFINITIONS, LESSONS, lessonById, SYNONYMS, type Choice, type Lesson, type Stage, type Voa } from './content'
import { familiesOf, familyByRoot, variantsOf, type Member, type Variant } from './vocab'
import { dueCards, weakCards, type Progress, type Skill } from './progress'
import type { ReviewItem } from './api'
import { LEARNABLE, shortMeaning, wordByName, wordCard, WORDS, type VocabWord } from './words'

export type Rng = () => number

interface Base {
  /** Big text on top (emoji, number) to attach an image to the knowledge. */
  big?: string
  /** If present this is a listening question: read this string aloud, show no text. */
  say?: string
  prompt: string
  why?: string
  seconds: number
  stage?: Stage
  skill?: Skill
  /** A question written by AI: labelled so the learner knows and can cross-check. */
  ai?: boolean
  /** A hint that does not reveal the answer, used when thinking time runs out. */
  hint?: string
}
export type Question =
  | (Base & { kind: 'choice'; card: string; options: string[]; answer: string })
  | (Base & { kind: 'type'; card: string; accept: string[] })
  | (Base & { kind: 'order'; card: string; words: string[]; answer: string })
  | (Base & { kind: 'match'; pairs: { card: string; left: string; right: string }[] })
  /** Read `target` aloud; the machine transcribes it then compares. */
  | (Base & { kind: 'speak'; card: string; target: string })

export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}
const sample = <T>(list: readonly T[], n: number, rng: Rng) => shuffle(list, rng).slice(0, n)
const one = <T>(list: readonly T[], rng: Rng) => list[Math.floor(rng() * list.length)]!

/** Ignores differences not worth counting as errors: case, curly quotes, trailing punctuation, extra spaces. */
const normalize = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim()
export const isRight = (typed: string, accept: string[]) => accept.some((a) => normalize(a) === normalize(typed))

/** The correct answer with at most two different distractors, shuffled. */
function options(answer: string, others: string[], rng: Rng): string[] {
  const wrong = [...new Set(others)].filter((o) => o && o !== answer)
  return shuffle([answer, ...sample(wrong, 2, rng)], rng)
}

function fromChoice(card: string, [stem, right, w1, w2, why]: Choice, rng: Rng, seconds = 30): Question {
  return { kind: 'choice', card, prompt: stem, options: shuffle([right, w1, w2], rng), answer: right, why, seconds }
}

function orderQuestion(card: string, sentence: string, rng: Rng): Question {
  const words = sentence.replace(/[.?!]$/, '').split(' ')
  let mixed = shuffle(words, rng)
  if (mixed.join(' ') === words.join(' ')) mixed = [...words].reverse()
  return { kind: 'order', card, prompt: 'Xếp thành câu đúng', words: mixed, answer: sentence, seconds: 45 }
}

/** A word long enough and made only of letters can be played in the word games. */
const playable = (word: string) => /^[A-Za-z]{4,10}$/.test(word)

/** Hides a few letters in the middle of a word (keeping the first and last): "banana" → "b_n_n_"... always hides at least two letters. */
export function blanked(word: string, rng: Rng): string {
  const inner = [...word].map((_, i) => i).filter((i) => i > 0 && i < word.length - 1)
  const hide = new Set(shuffle(inner, rng).slice(0, Math.max(2, Math.ceil(inner.length / 2))))
  return [...word].map((c, i) => (hide.has(i) ? '_' : c)).join(' ')
}

/** Two word games: fill in the missing letters, arrange letters into a word. */
function letterGames(card: string, word: string, meaning: string, extra: Partial<Base> = {}): Maker[] {
  if (!playable(word)) return []
  const fill: Maker = (rng) => ({ ...extra, kind: 'type', card, prompt: `Điền chữ còn thiếu: ${blanked(word, rng)}  (${meaning})`, accept: [word], seconds: 45 })
  const scramble: Maker = (rng) => {
    const letters = [...word]
    let mixed = shuffle(letters, rng)
    if (mixed.join('') === word) mixed = [...letters].reverse()
    return { ...extra, kind: 'order', card, prompt: `Xếp chữ cái thành từ: ${meaning}`, words: mixed, answer: letters.join(' '), seconds: 45 }
  }
  return [fill, scramble]
}

/** `hard`: cards that have been through a few reviews must be typed out instead of just recognised. */
type Maker = (rng: Rng, hard: boolean) => Question

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length
const plainWord = (text: string) => text.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, '')
const CONTENT = new Set(LEARNABLE.slice(0, 1500).map((w) => w.w))

/** Punches a common content word out of the sentence; chosen deterministically per sentence so the card id does not change. */
function gap(sentence: string): { stem: string; answer: string } | null {
  const parts = sentence.split(' ')
  const found = parts.map((p, at) => ({ at, word: plainWord(p) })).filter(({ word }) => word.length > 2 && CONTENT.has(word.toLowerCase()))
  if (!found.length) return null
  const { at, word } = found[sentence.length % found.length]!
  return { stem: parts.map((p, i) => (i === at ? p.replace(word, '___') : p)).join(' '), answer: word }
}

/** Sentences as English – Vietnamese pairs: pick the meaning, listen and pick, repeat, arrange words. */
function phraseMakers(lesson: Lesson, list: [string, string][], kind: string, out: [string, Maker][]) {
  const { stage } = lesson
  const english = list.map((p) => p[0])
  const vietnamese = list.map((p) => p[1])
  for (const [en, vi] of list) {
    const card = `${kind}|${lesson.id}|${en}`
    const say: Maker = (rng) => ({ kind: 'choice', card, prompt: `Bạn muốn nói: “${vi}”`, options: options(en, english, rng), answer: en, seconds: 40, stage, skill: 'talk' })
    const listen: Maker = (rng) => ({ kind: 'choice', card, say: en, prompt: 'Nghe và chọn nghĩa', options: options(vi, vietnamese, rng), answer: vi, why: en, seconds: 40, stage, skill: 'listening' })
    const speak: Maker = () => ({ kind: 'speak', card, target: en, prompt: `Nói bằng tiếng Anh: “${vi}”`, seconds: 45, stage, skill: 'speaking' })
    const blank = gap(en)
    const dictation: Maker = () => ({ kind: 'type', card, say: en, prompt: `Nghe và điền: ${blank!.stem} (${vi})`, accept: [blank!.answer], why: en, seconds: 45, stage, skill: 'listening' })
    const arrange: Maker = (rng) => ({ ...orderQuestion(card, en, rng), prompt: `Xếp thành câu: “${vi}”`, stage, skill: 'talk' })
    // Fill in the exact word of the example sentence just learned.
    const fill: Maker = () => ({ kind: 'type', card, prompt: `Điền: ${blank!.stem} (${vi})`, accept: [blank!.answer], why: en, seconds: 45, stage, skill: 'vocab' })
    const hardForms = [speak, ...(blank ? [dictation, fill] : []), ...(wordsIn(en) >= 4 && wordsIn(en) <= 10 && !/[,?!.]./.test(en) ? [arrange] : [])]
    out.push([card, (rng, hard) => one(hard ? hardForms : [say, listen], rng)(rng, hard)])
  }
}

/** VOA lessons: fill in words in the dialogue, listen and fill, arrange sentences, pick the reply, and the lesson's new words. */
function voaMakers(lesson: Lesson, voa: Voa, out: [string, Maker][]) {
  const { stage } = lesson
  const spoken = voa.lines.filter(([who]) => who)
  const usable = spoken.filter(([, text]) => wordsIn(text) >= 3 && wordsIn(text) <= 14 && !/[…[\]()“”"]|\.\.|--/.test(text))
  const gaps = [...new Map(usable.flatMap(([who, text]) => { const g = gap(text); return g ? [[text, { who, text, ...g }] as const] : [] })).values()]
  const answers = [...new Set(gaps.map((g) => g.answer))]
  gaps.forEach(({ who, text, stem, answer }, i) => {
    const card = `d|${lesson.id}|${text}`
    const pickWord: Maker = (rng) => ({ kind: 'choice', card, prompt: `${who}: ${stem}`, options: options(answer, answers.filter((a) => a.toLowerCase() !== answer.toLowerCase()), rng), answer, why: text, seconds: 40, stage, skill: 'talk' })
    const dictation: Maker = () => ({ kind: 'type', card, say: text, prompt: `Nghe và điền: ${stem}`, accept: [answer], why: text, seconds: 45, stage, skill: 'listening' })
    const arrange: Maker = (rng) => ({ ...orderQuestion(card, text, rng), stage, skill: 'grammar' })
    const canOrder = wordsIn(text) >= 4 && wordsIn(text) <= 9 && !/[,;:]|[.?!]./.test(text)
    const forms = answers.length >= 3 ? [pickWord, dictation] : [dictation]
    // Sprinkles sentence-arranging and listen-and-fill types even when the card is still new.
    const first = i % 3 === 2 && canOrder ? arrange : i % 3 === 1 ? dictation : forms[0]!
    out.push([card, (rng, hard) => (hard ? one([dictation, ...(canOrder ? [arrange] : [])], rng) : first)(rng, hard)])
  })
  const replies = [...new Map(spoken.flatMap(([who, text], i) => {
    const next = spoken[i + 1]
    return next && next[0] !== who && /\?$/.test(text) && wordsIn(text) <= 14 && wordsIn(next[1]) <= 12 ? [[text, { who, text, reply: next[1] }] as const] : []
  })).values()]
  const others = [...new Set(spoken.map(([, t]) => t).filter((t) => !t.endsWith('?') && wordsIn(t) <= 12))]
  for (const { who, text, reply } of replies.slice(0, 8)) {
    const card = `p|${lesson.id}|${text}`
    if (others.length < 4) break
    out.push([card, (rng) => ({ kind: 'choice', card, prompt: `${who} hỏi: “${text}” Trong bài, câu đáp là:`, options: options(reply, others.filter((o) => o !== reply), rng), answer: reply, seconds: 40, stage, skill: 'talk' })])
  }
  const meanings = voa.notes.map((n) => n[1])
  if (voa.notes.length >= 3) {
    for (const [word, meaning] of voa.notes) {
      const card = `n|${lesson.id}|${word}`
      out.push([card, (rng) => ({ kind: 'choice', card, prompt: `“${word}” nghĩa là:`, options: options(meaning, meanings, rng), answer: meaning, seconds: 40, stage, skill: 'vocab' })])
    }
  }
}

/** Each word substitution of a sentence frame is a card: recognise meaning, pick the word, listen, arrange, write, speak. */
function frameMakers(lesson: Lesson, out: [string, Maker][]) {
  const { stage } = lesson
  for (const group of (lesson.frames ?? []).map(variantsOf)) {
    const meanings = group.map((v) => v.vi)
    const slots = group.map((v) => v.slot)
    for (const v of group) {
      const card = `k|${lesson.id}|${v.en}`
      const meaning: Maker = (rng) => ({ kind: 'choice', card, prompt: `“${v.en}” nghĩa là:`, options: options(v.vi, meanings, rng), answer: v.vi, seconds: 30, stage, skill: 'talk' })
      const listen: Maker = (rng) => ({ kind: 'choice', card, say: v.en, prompt: 'Nghe và chọn nghĩa', options: options(v.vi, meanings, rng), answer: v.vi, why: v.en, seconds: 40, stage, skill: 'listening' })
      const pick: Maker = (rng) => ({ kind: 'choice', card, prompt: `${v.vi} → ${v.frame}`, options: options(v.slot, slots, rng), answer: v.slot, why: v.en, seconds: 30, stage, skill: 'vocab' })
      const write: Maker = () => ({ kind: 'type', card, prompt: `${v.frame} (${v.slotVi})`, accept: [v.slot], why: v.en, seconds: 45, stage, skill: 'vocab' })
      const dictate: Maker = () => ({ kind: 'type', card, say: v.en, prompt: `Nghe và điền: ${v.frame}`, accept: [v.slot], why: `${v.en} – ${v.vi}`, seconds: 45, stage, skill: 'listening' })
      const build: Maker = (rng) => ({ ...orderQuestion(card, v.en, rng), prompt: `Xếp thành câu: “${v.vi}”`, stage, skill: 'grammar' })
      const speak: Maker = () => ({ kind: 'speak', card, target: v.en, prompt: `Nói bằng tiếng Anh: “${v.vi}”`, seconds: 45, stage, skill: 'speaking' })
      const arrange = wordsIn(v.en) >= 4 && wordsIn(v.en) <= 10 && !/[,"]/.test(v.en)
      // The Vietnamese meaning already contains the word to fill in (proper name, word to spell) so only ask by ear.
      const easy = [meaning, listen, ...(v.obvious ? [] : [pick])]
      const hard = [dictate, speak, ...(arrange ? [build] : []), ...(v.obvious ? [] : [write])]
      out.push([card, (rng, isHard) => one(isHard ? hard : easy, rng)(rng, isHard)])
    }
  }
}

/** A root's word family: recognise meaning, pick the right part of speech, rewrite by yourself. */
function familyMaker(card: string, members: Member[], stage?: Stage): Maker {
  const base = { card, stage, skill: 'vocab' as const }
  const why = members.map((m) => `${m.word} (${m.pos}) ${m.vi}`).join(' · ')
  return (rng, hard) => {
    const member = one(members, rng)
    const words = members.map((m) => m.word)
    const meanings = members.map((m) => m.vi)
    if (hard) return { ...base, kind: 'type', say: member.word, prompt: `Họ từ “${members[0]!.word}” — nghe và viết từ (${member.pos}): ${member.vi}`, accept: [member.word], why, seconds: 45 }
    return rng() < 0.5
      ? { ...base, kind: 'choice', prompt: `Trong họ từ “${members[0]!.word}”, từ nào là (${member.pos}) ${member.vi}?`, options: options(member.word, words, rng), answer: member.word, why, seconds: 40 }
      : { ...base, kind: 'choice', prompt: `“${member.word}” (${member.pos}) nghĩa là:`, options: options(member.vi, meanings, rng), answer: member.vi, why, seconds: 30 }
  }
}

function makers(lesson: Lesson): [string, Maker][] {
  const out: [string, Maker][] = []
  const id = (kind: string, key: string) => `${kind}|${lesson.id}|${key}`
  const stage = lesson.stage

  if (lesson.unit) {
    phraseMakers(lesson, lesson.unit.phrases, 's', out)
    phraseMakers(lesson, lesson.unit.model, 'm', out)
  }
  if (lesson.voa) voaMakers(lesson, lesson.voa, out)
  // Every example in a lesson comes back as an exercise.
  if ((lesson.examples?.length ?? 0) >= 3) phraseMakers(lesson, lesson.examples!, 'e', out)
  frameMakers(lesson, out)
  for (const [say, ask, right, w1, w2] of lesson.listens ?? []) {
    const card = id('h', say)
    out.push([card, (rng) => ({ kind: 'choice', card, say, prompt: ask, options: shuffle([right, w1, w2], rng), answer: right, why: say, seconds: 40, stage, skill: 'listening' })])
  }
  for (const members of familiesOf(lesson)) {
    const card = id('y', members[0]!.word)
    out.push([card, familyMaker(card, members, stage)])
  }

  for (const c of lesson.choices ?? []) {
    const card = id('c', c[0] + c[1])
    out.push([card, (rng) => ({ ...fromChoice(card, c, rng), stage })])
  }
  for (const [stem, answer] of lesson.fills ?? []) {
    const card = id('i', stem)
    out.push([card, () => ({ kind: 'type', card, prompt: stem, accept: answer.split('|'), seconds: 45, stage })])
  }
  for (const sentence of lesson.orders ?? []) {
    const card = id('o', sentence)
    out.push([card, (rng) => ({ ...orderQuestion(card, sentence, rng), stage })])
  }
  for (const word of lesson.words ?? []) {
    const card = id('w', word.en)
    const all = lesson.words!
    const picture: Maker = (rng) => ({ kind: 'choice', card, big: word.emoji, prompt: `Từ tiếng Anh của “${word.vi}”`, options: options(word.en, all.map((w) => w.en), rng), answer: word.en, why: word.ex, seconds: 30, stage })
    const listen: Maker = (rng) => ({ kind: 'choice', card, say: word.en, prompt: 'Nghe và chọn nghĩa', options: options(word.vi, all.map((w) => w.vi), rng), answer: word.vi, why: `${word.en} – ${word.ex}`, seconds: 40, stage })
    const spell: Maker = () => ({ kind: 'type', card, big: word.emoji, prompt: `Gõ từ tiếng Anh: “${word.vi}”`, accept: [word.en], why: word.ex, seconds: 45, stage })
    const found = word.ex.toLowerCase().indexOf(word.en.toLowerCase())
    // Only punch a hole when the word stands whole, avoiding sentences like "___s".
    const at = /[a-z]/i.test(word.ex[found + word.en.length] ?? '') ? -1 : found
    const cloze: Maker = () => ({ kind: 'type', card, big: word.emoji, prompt: `${word.ex.slice(0, at)}___${word.ex.slice(at + word.en.length)} (${word.vi})`, accept: [word.en], why: word.ex, seconds: 45, stage })
    const games = letterGames(card, word.en, word.vi, { big: word.emoji, why: word.ex, stage })
    out.push([card, (rng, hard) => one(hard ? [spell, listen, ...(at < 0 ? [] : [cloze]), ...games] : [picture, listen], rng)(rng, hard)])
  }
  for (const family of lesson.families ?? []) {
    const card = id('f', family.base)
    const { sentence, answer } = family.gap
    const forms = family.forms.flatMap((f) => f.word.split(', '))
    const why = family.forms.map((f) => `${f.word} (${f.pos})`).join(' · ')
    const member: Maker = (rng) => {
      const word = one(forms, rng)
      return { kind: 'type', card, big: family.emoji, say: word, prompt: `Họ từ “${family.base}”: nghe và viết lại từ`, accept: [word], why, seconds: 40, stage, skill: 'vocab' }
    }
    out.push([card, (rng, hard) => hard
      ? one<Maker>([() => ({ kind: 'type', card, big: family.emoji, prompt: `Dạng đúng của “${family.base}”: ${sentence}`, accept: [answer], why, seconds: 45, stage }), member], rng)(rng, hard)
      : { kind: 'choice', card, big: family.emoji, prompt: sentence, options: options(answer, forms, rng), answer, why, seconds: 40, stage }])
  }
  const rows = lesson.rows ?? []
  for (const row of rows) {
    const card = id('r', row.label)
    const listen: Maker = (rng) => ({ kind: 'choice', card, say: row.say, prompt: 'Nghe và chọn đáp án đúng', options: options(row.label, rows.map((r) => r.label), rng), answer: row.label, why: row.note, seconds: 40, stage })
    if (lesson.rowQuiz === 'numbers') {
      const read: Maker = (rng) => ({ kind: 'choice', card, big: row.label, prompt: 'Đọc là gì?', options: options(row.say, rows.map((r) => r.say), rng), answer: row.say, seconds: 30, stage })
      // Digits alone are accepted only when removing punctuation does not change the value (3.5 differs from 35, 1/2 differs from 12).
      const digits = /[./]/.test(row.label) ? [] : [row.label.replace(/\D/g, ''), row.label.replaceAll(',', '')]
      const dictation: Maker = () => ({ kind: 'type', card, say: row.say, prompt: 'Nghe và gõ lại bằng chữ số', accept: [row.label, ...digits], why: row.say, seconds: 40, stage })
      out.push([card, (rng, hard) => one([read, hard ? dictation : listen], rng)(rng, hard)])
    } else if (lesson.rowQuiz === 'pairs' && row.note) {
      const meaning: Maker = (rng) => ({ kind: 'choice', card, prompt: row.note, options: options(row.label, rows.map((r) => r.label), rng), answer: row.label, seconds: 30, stage })
      out.push([card, (rng, hard) => one([meaning, listen], rng)(rng, hard)])
    } else if (lesson.rowQuiz === 'letters') {
      const letter = row.label.split(' ')[0]!
      const typed: Maker = () => ({ kind: 'type', card, say: row.say, prompt: 'Nghe và gõ chữ cái', accept: [letter, row.label], why: row.note, seconds: 30, stage, skill: 'listening' })
      out.push([card, (rng, hard) => (hard ? typed : listen)(rng, hard)])
    } else out.push([card, listen])
  }
  return out
}

/** The four vocabulary types of the Core part. */
function examBank(): [string, Maker][] {
  const pairBank = (kind: string, list: [string, string][], prompt: (left: string) => string): [string, Maker][] =>
    list.map(([left, right]) => {
      const card = `x|${kind}|${left} ${right}`
      return [card, (rng) => ({ kind: 'choice', card, prompt: prompt(left), options: options(right, list.map((p) => p[1]), rng), answer: right, why: `${left} → ${right}`, seconds: 30 })]
    })
  return [
    ...pairBank('syn', SYNONYMS, (w) => `Từ gần nghĩa nhất với “${w}”`),
    ...pairBank('def', DEFINITIONS, (w) => `Chọn từ có nghĩa: “${w}”`),
    ...COLLOCATIONS.map((c): [string, Maker] => [`x|col|${c[0]}`, (rng) => fromChoice(`x|col|${c[0]}`, c, rng)]),
    ...COMPLETIONS.map((c): [string, Maker] => [`x|sen|${c[0]}`, (rng) => fromChoice(`x|sen|${c[0]}`, c, rng)])
  ]
}

/** A question for a word in the 3000-word store; distractors come from words of similar frequency. */
function wordMaker(word: VocabWord): Maker {
  const card = wordCard(word.w)
  const at = Math.max(0, LEARNABLE.indexOf(word))
  const near = LEARNABLE.slice(Math.max(0, at - 30), at + 30).filter((w) => w !== word)
  const meaning = shortMeaning(word)
  const why = `${word.w} ${word.i ?? ''} — ${meaning}${word.x ? `. ${word.x[0]}` : ''}`
  const base = { card, why, skill: 'vocab' as const }
  const recognise: Maker = (rng) => ({ ...base, kind: 'choice', prompt: `“${word.w}” nghĩa là:`, options: options(meaning, near.map(shortMeaning), rng), answer: meaning, seconds: 30 })
  const recall: Maker = (rng) => ({ ...base, kind: 'choice', prompt: `Từ nào nghĩa là: ${meaning}`, options: options(word.w, near.map((w) => w.w), rng), answer: word.w, seconds: 30 })
  const listen: Maker = (rng) => ({ ...base, kind: 'choice', say: word.w, prompt: 'Nghe và chọn nghĩa', options: options(meaning, near.map(shortMeaning), rng), answer: meaning, seconds: 40, skill: 'listening' })
  const define: Maker = (rng) => ({ ...base, kind: 'choice', prompt: `Chọn từ đúng với định nghĩa: ${word.d}`, options: options(word.w, near.map((w) => w.w), rng), answer: word.w, seconds: 40 })
  const spell: Maker = () => ({ ...base, kind: 'type', say: word.w, prompt: `Nghe và gõ lại từ: ${meaning}`, accept: [word.w], seconds: 45 })
  const forms = [word.w, ...word.f]
  const found = word.x && forms.map((f) => ({ f, m: new RegExp(`\\b${f}\\b`, 'i').exec(word.x![0]) })).find((x) => x.m)
  const cloze: Maker = () => ({ ...base, kind: 'type', prompt: `${word.x![0].slice(0, found!.m!.index)}___${word.x![0].slice(found!.m!.index + found!.m![0].length)} (${word.x![1]})`, accept: [found!.m![0]], seconds: 60 })
  const easy = [recognise, recall, listen, ...(word.d ? [define] : [])]
  const hard = [spell, ...(found ? [cloze] : []), ...letterGames(card, word.w, meaning, base)]
  return (rng, isHard) => one(isHard ? hard : easy, rng)(rng, isHard)
}

const INDEX = new Map<string, Maker>([...LESSONS.flatMap(makers), ...examBank()])

function maker(card: string): Maker | undefined {
  if (!card.startsWith('v|')) return INDEX.get(card)
  const word = wordByName.get(card.slice(2))
  return word && wordMaker(word)
}

export const cardsOf = (lesson: Lesson) => makers(lesson).map(([id]) => id)

const rank = (q: Question) => (q.kind === 'speak' ? 4 : q.kind === 'type' ? 3 : q.kind === 'order' ? 2 : q.say ? 1 : 0)

/** The different ways of asking one card, from easy to hard. */
export function formsOf(card: string, rng: Rng = Math.random): Question[] {
  const make = maker(card)
  if (!make) return []
  const seen = new Map<string, Question>()
  for (let i = 0; i < 24; i++) {
    const q = make(rng, i % 2 === 1)
    if (q.kind !== 'match') seen.set(`${q.kind}|${q.say ?? ''}|${q.prompt}`, q)
  }
  return [...seen.values()].sort((a, b) => rank(a) - rank(b))
}

const SKILL_OF_CATEGORY: Record<string, Skill> = { grammar: 'grammar', writing: 'grammar', vocab: 'vocab', family: 'vocab', exam: 'grammar' }

/** The skill of a question, for strength/weakness statistics. */
export function skillOf(q: Question, card = q.kind === 'match' ? (q.pairs[0]?.card ?? '') : q.card): Skill {
  if (q.skill) return q.skill
  if (q.say) return 'listening'
  if (q.kind === 'speak') return 'speaking'
  if (/^[vwfxy]\|/.test(card)) return 'vocab'
  return SKILL_OF_CATEGORY[lessonById.get(card.split('|')[1] ?? '')?.cat ?? ''] ?? 'talk'
}

export const hasCard = (card: string) => !!maker(card)

const build = (card: string, state: Progress | null, rng: Rng, hard = (state?.cards[card]?.box ?? 0) >= 2): Question | null =>
  maker(card)?.(rng, hard) ?? null
const buildAll = (cards: string[], state: Progress | null, rng: Rng) => cards.flatMap((c) => build(c, state, rng) ?? [])

/** Match 5 words with meanings. */
export function matchQuestion(lesson: Lesson, rng: Rng = Math.random): Question | null {
  if ((lesson.words?.length ?? 0) < 5) return null
  const pairs = sample(lesson.words!, 5, rng).map((w) => ({ card: `w|${lesson.id}|${w.en}`, left: `${w.emoji} ${w.en}`, right: w.vi }))
  return { kind: 'match', prompt: 'Ghép từ với nghĩa', pairs, seconds: 60 }
}

const PRACTICE_SIZE = 16

/** Exercises right after a lesson: all types, the lesson's hand-written questions always present. */
export function lessonPractice(lesson: Lesson, state: Progress | null = null, rng: Rng = Math.random): Question[] {
  const cards = cardsOf(lesson)
  const authored = sample(cards.filter((c) => /^[cio]\|/.test(c)), 8, rng)
  const rest = sample(cards.filter((c) => !authored.includes(c)), PRACTICE_SIZE - authored.length, rng)
  const picked = [...authored, ...rest].flatMap((c, i) => build(c, state, rng, (state?.cards[c]?.box ?? 0) >= 2 || (!!lesson.unit && i % 4 === 0)) ?? [])
  const match = matchQuestion(lesson, rng)
  return [...shuffle(picked, rng), ...(match ? [match] : [])]
}

const REVIEW_SIZE = 18

/** The review part built on the machine: due cards, often-wrong cards, then any learned cards to fill the set. */
export function reviewQuiz(state: Progress, today: string, rng: Rng = Math.random, size = REVIEW_SIZE, hardRate = 0.3): Question[] {
  if (size <= 0) return []
  const known = Object.keys(state.cards).filter((c) => maker(c))
  const due = dueCards(state, today).filter((c) => maker(c))
  const cards = [...new Set([...due.slice(0, Math.max(0, size - 4)), ...sample(weakCards(state).filter((c) => maker(c)), 4, rng), ...shuffle(known, rng)])].slice(0, size)
  // Mixes in questions that must be typed or spoken, even for new cards; the higher the level the more are mixed in.
  return shuffle(cards.flatMap((c) => build(c, state, rng, (state.cards[c]?.box ?? 0) >= 2 || rng() < hardRate) ?? []), rng)
}

/** Exercises right after learning a group of new words: two questions per word, the second harder. */
export function wordPractice(words: VocabWord[], rng: Rng = Math.random): Question[] {
  const cards = words.map((w) => wordCard(w.w))
  return [...shuffle(cards, rng).flatMap((c) => build(c, null, rng, false) ?? []), ...shuffle(cards, rng).flatMap((c) => build(c, null, rng, true) ?? [])]
}

const grammarGaps = (stage: Stage) => LESSONS.filter((l) => l.stage === stage && l.cat === 'grammar')
  .flatMap((l) => (l.choices ?? []).filter((c) => c[0].includes('___')).map((c) => ({ card: `c|${l.id}|${c[0] + c[1]}`, stage })))

/** English definition → word, the fifth type for Core sets, drawn from the 3000-word store so every set is new. */
function definitionItems(n: number, rng: Rng): Question[] {
  const pool = WORDS.slice(400, 2800).filter((w) => !w.s && w.d && !w.d.toLowerCase().includes(w.w))
  return sample(pool, n, rng).map((w) => {
    const near = pool.slice(Math.max(0, pool.indexOf(w) - 40), pool.indexOf(w) + 40).filter((x) => x !== w)
    return { kind: 'choice', card: wordCard(w.w), prompt: `Chọn từ có nghĩa: “${w.d}”`, options: options(w.w, near.map((x) => x.w), rng), answer: w.w, why: `${w.w}: ${shortMeaning(w)}`, seconds: 30, skill: 'vocab' }
  })
}

/** Core like the real exam: 25 grammar questions, then 25 vocabulary questions. */
export function coreExam(rng: Rng = Math.random): Question[] {
  const grammar = ([['a1', 5], ['a2', 8], ['b1', 8], ['b2', 4]] as const).flatMap(([stage, n]) => sample(grammarGaps(stage), n, rng).map((g) => g.card))
  const bank = [...INDEX.keys()]
  const vocab = ([['syn', 5], ['def', 4], ['col', 5], ['sen', 5]] as const).flatMap(([kind, n]) => sample(bank.filter((c) => c.startsWith(`x|${kind}|`)), n, rng))
  return [...buildAll([...grammar, ...vocab], null, rng), ...definitionItems(6, rng)]
}

export const PLACEMENT_STAGES = ['a1', 'a2', 'b1', 'b2'] as const

/** Try-out: 24 grammar questions spread from A1 to B2 to see where you stand. */
export const levelTest = (rng: Rng = Math.random): Question[] =>
  PLACEMENT_STAGES.flatMap((stage) => buildAll(sample(grammarGaps(stage), 6, rng).map((g) => g.card), null, rng))

/** The level that needs study: the first level scoring under 2/3; scoring too low at A1 means foundations. */
export function levelFrom(score: Partial<Record<Stage, number>>): Stage {
  if ((score.a1 ?? 0) < 3) return 'start'
  return PLACEMENT_STAGES.find((s) => (score[s] ?? 0) < 4) ?? 'b2'
}

/** What the card is about: the English sentence and the meaning or lesson name. */
export function describe(card: string): { en: string; vi: string } | null {
  const [kind = '', lessonId = '', ...rest] = card.split('|')
  if (kind === 'v') {
    const word = wordByName.get(lessonId)
    return word ? { en: word.w, vi: shortMeaning(word) } : null
  }
  if (kind === 'x') return { en: rest.join('|'), vi: 'Từ vựng Core' }
  const lesson = lessonById.get(lessonId)
  const key = rest.join('|')
  if (!lesson || !key) return null
  if (kind === 'w') {
    const word = lesson.words?.find((w) => w.en === key)
    return word ? { en: word.en, vi: word.vi } : null
  }
  if (kind === 'k') {
    const v = lesson.frames?.flatMap(variantsOf).find((x: Variant) => x.en === key)
    return v ? { en: v.en, vi: v.vi } : null
  }
  if (kind === 'h') {
    const item = lesson.listens?.find((l) => l[0] === key)
    return item ? { en: item[0], vi: `${item[1]} ${item[2]}` } : null
  }
  if (kind === 'y') {
    const members = familyByRoot(key)
    return members ? { en: members.map((m) => m.word).join(', '), vi: members[0]!.vi } : null
  }
  if (kind === 's' || kind === 'm' || kind === 'e') {
    const pair = (kind === 's' ? lesson.unit?.phrases : kind === 'm' ? lesson.unit?.model : lesson.examples)?.find((p) => p[0] === key)
    return pair ? { en: pair[0], vi: pair[1] } : null
  }
  if (kind === 'c') {
    const choice = lesson.choices?.find((c) => c[0] + c[1] === key)
    return choice ? { en: choice[0].includes('___') ? choice[0].replace('___', choice[1]) : `${choice[0]} ${choice[1]}`, vi: lesson.title } : null
  }
  if (kind === 'i') {
    const fill = lesson.fills?.find((f) => f[0] === key)
    return fill ? { en: fill[0].replace('___', fill[1].split('|')[0]!), vi: lesson.title } : null
  }
  return { en: key, vi: lesson.title }
}

/** Turns an AI-written question into an app question. */
export function aiQuestion(item: ReviewItem, rng: Rng = Math.random): Question {
  const base = { card: item.card, why: item.why, hint: item.hint, ai: true }
  if (item.type === 'choice' || item.type === 'listen') {
    return { ...base, kind: 'choice', say: item.type === 'listen' ? item.say : undefined, prompt: item.prompt, options: shuffle(item.options, rng), answer: item.options[0], seconds: 45 }
  }
  if (item.type === 'type') return { ...base, kind: 'type', prompt: item.prompt, accept: item.accept, seconds: 60 }
  if (item.type === 'speak') return { ...base, kind: 'speak', prompt: item.prompt, target: item.target, seconds: 60, skill: 'speaking' }
  return { ...orderQuestion(item.card, item.sentence, rng), prompt: `Xếp thành câu: “${item.prompt}”`, why: item.why, hint: item.hint, ai: true, seconds: 60 }
}

/** Number listening: the -teen / -ty trap and big numbers. */
export function numberDrill(rng: Rng = Math.random): Question[] {
  const int = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1))
  const numbers = [int(13, 19), int(3, 9) * 10, int(21, 99), int(21, 99), int(101, 999), int(101, 999), int(1001, 9999), int(1950, 2030), int(13, 19) * 100, int(10, 99) * 1000]
  return shuffle(numbers, rng).map((n) => ({ kind: 'type', card: '', say: String(n), prompt: 'Nghe và gõ bằng chữ số', accept: [String(n)], seconds: 30 }))
}

const NAMES = ['BROWN', 'GREEN', 'WILSON', 'TAYLOR', 'HUGHES', 'JAMES', 'MARTIN', 'QUIGLEY', 'JOHNSON', 'WEBB', 'KHAN', 'FOSTER', 'ZHANG', 'VICKERY']

export const spellingDrill = (rng: Rng = Math.random): Question[] =>
  sample(NAMES, 8, rng).map((name) => ({ kind: 'type', card: '', say: [...name].join(', '), prompt: 'Nghe đánh vần và gõ lại tên', accept: [name], seconds: 30 }))
