/** Toàn bộ tiến độ học và các quy tắc đổi nó. Hàm thuần: main lưu, test chạy được không cần Electron. */
import { LESSONS, type Lesson } from './content'
import { PATH, TOPICS } from './content/path'
import { NEW_WORDS } from './words'

/** Hộp Leitner: nhớ đúng thì lần ôn sau cách xa dần (ngày). */
export const INTERVALS = [1, 2, 4, 7, 15, 30]
const HISTORY_LIMIT = 300

export const SKILLS = {
  listening: 'Nghe',
  speaking: 'Nói',
  vocab: 'Từ vựng',
  grammar: 'Ngữ pháp',
  talk: 'Giao tiếp & cơ bản',
  writing: 'Viết'
} as const
export type Skill = keyof typeof SKILLS

export interface Card { box: number; due: string; wrong?: number }
export interface DayLog {
  lessons: string[]
  minutes: number
  answers: number
  correct: number
  words?: number
  reviewed?: boolean
  /** Chương của các buổi học hằng ngày đã xong trong ngày. */
  daily?: string[]
  /** Mỗi kỹ năng: [số câu, số đúng]. */
  skills?: Partial<Record<Skill, [number, number]>>
}
export type QuizKind = 'review' | 'practice' | 'exam' | 'words' | 'talk'
/** `total` bằng 0: buổi luyện viết, nói không chấm đúng sai. `level`: mức AI ước lượng. */
export interface QuizLog { date: string; kind: QuizKind; label: string; correct: number; total: number; level?: string }

export interface Progress {
  learned: Record<string, string>
  cards: Record<string, Card>
  days: Record<string, DayLog>
  history: QuizLog[]
  drafts: Record<string, string>
  /** Các phần đã làm xong của từng chương. */
  parts: Record<string, string[]>
  /** Kết quả lần làm gần nhất của từng phần: [đúng, số câu]. */
  scores: Record<string, Record<string, [number, number]>>
  /** Buổi học bài mới đang có: vài chương nhỏ lấy từ vài bài khác nhau; buổi đầu ngày kèm từ mới. */
  session: DailySession | null
  /** Bước đang học dở của một nội dung (chương, hoặc `words:<ngày>`), để mở lại đúng chỗ. */
  steps?: Record<string, number>
}

/** `round` 1 là bài học hôm nay, từ 2 trở đi là học thêm. */
export interface DailySession { date: string; chapters: string[]; round: number }

export const EMPTY: Progress = { learned: {}, cards: {}, days: {}, history: [], drafts: {}, parts: {}, scores: {}, session: null }

export interface Answer { card: string; correct: boolean; skill: Skill }

export type Action =
  | { type: 'lesson'; id: string; done: boolean; cards: string[]; minutes: number }
  /** `review`: lượt có từ đã học (hết kho từ mới, hoặc bù cho đủ mười): vẫn tính là đã học trong ngày. */
  | { type: 'words'; cards: string[]; review?: boolean }
  | { type: 'part'; id: string; part: string; correct?: number; total?: number }
  /** Nhớ nội dung đang học tới bước nào; `at` bằng 0 thì xoá. */
  | { type: 'step'; id: string; at: number }
  /** Mở buổi học: đang dở thì giữ nguyên, đã xong hoặc sang ngày thì xếp chương mới. */
  | { type: 'session' }
  | { type: 'answer'; results: Answer[] }
  | { type: 'finish'; kind: QuizKind; label: string; correct: number; total: number; level?: string }
  | { type: 'draft'; id: string; text: string }
  | { type: 'reset' }

const pad = (n: number) => String(n).padStart(2, '0')
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function addDays(day: string, n: number): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

const withoutStep = (steps: Progress['steps'], id: string) => Object.fromEntries(Object.entries(steps ?? {}).filter(([key]) => key !== id))
const blankDay = (): DayLog => ({ lessons: [], minutes: 0, answers: 0, correct: 0 })

/** Đưa thẻ mới vào lịch ôn; thẻ đã có (từng trả lời sai) giữ nguyên lịch. */
function enrol(cards: Progress['cards'], ids: string[], today: string) {
  const next = { ...cards }
  for (const id of ids) next[id] ??= { box: 0, due: addDays(today, 1) }
  return next
}

export function reduce(state: Progress, action: Action, today: string): Progress {
  const log = state.days[today] ?? blankDay()
  const withDay = (day: DayLog) => ({ ...state.days, [today]: day })
  switch (action.type) {
    case 'lesson': {
      if (action.done === action.id in state.learned) return state
      const learned = { ...state.learned }
      if (action.done) {
        learned[action.id] = today
        const steps = withoutStep(state.steps, action.id)
        const daily = todaySession(state, today)?.chapters.includes(action.id) ? [...(log.daily ?? []), action.id] : log.daily
        return { ...state, learned, steps, cards: enrol(state.cards, action.cards, today), days: withDay({ ...log, daily, lessons: [...log.lessons, action.id], minutes: log.minutes + action.minutes }) }
      }
      const when = learned[action.id]!
      delete learned[action.id]
      const cards = { ...state.cards }
      for (const id of action.cards) delete cards[id]
      const days = { ...state.days }
      const old = days[when]
      if (old) {
        const next = { ...old, daily: old.daily?.filter((l) => l !== action.id), lessons: old.lessons.filter((l) => l !== action.id), minutes: Math.max(0, old.minutes - action.minutes) }
        if (next.lessons.length || next.answers || next.words || state.history.some((h) => h.date === when)) days[when] = next
        else delete days[when]
      }
      return { ...state, learned, cards, days }
    }
    case 'part': {
      const done = state.parts[action.id] ?? []
      const parts = done.includes(action.part) ? state.parts : { ...state.parts, [action.id]: [...done, action.part] }
      const scores = action.total ? { ...state.scores, [action.id]: { ...state.scores[action.id], [action.part]: [action.correct ?? 0, action.total] as [number, number] } } : state.scores
      return { ...state, parts, scores, days: withDay(log) }
    }
    case 'step': {
      // Bước "words:<ngày>" của những ngày trước không còn dùng nữa.
      const kept = Object.fromEntries(Object.entries(state.steps ?? {}).filter(([key]) => !key.startsWith('words:') || key === `words:${today}`))
      if (!action.at) return { ...state, steps: withoutStep(kept, action.id) }
      return { ...state, steps: { ...kept, [action.id]: action.at } }
    }
    case 'session': {
      const current = todaySession(state, today)
      if (current && !sessionFinished(state, today)) return state
      const chapters = dailyPicks(state).map((l) => l.id)
      return chapters.length ? { ...state, session: { date: today, chapters, round: (current?.round ?? 0) + 1 } } : state
    }
    case 'words': {
      const fresh = action.cards.filter((id) => !(id in state.cards))
      // Bấm lại cùng một lượt thì không tính hai lần.
      if (action.review ? !action.cards.length || (log.words ?? 0) >= NEW_WORDS : !fresh.length) return state
      const studied = action.review ? action.cards.length : fresh.length
      return { ...state, steps: withoutStep(state.steps, `words:${today}`), cards: enrol(state.cards, fresh, today), days: withDay({ ...log, words: (log.words ?? 0) + studied, minutes: log.minutes + Math.ceil(studied / 2) }) }
    }
    case 'answer': {
      if (!action.results.length) return state
      const cards = { ...state.cards }
      const skills = { ...log.skills }
      for (const { card, correct, skill } of action.results) {
        const [n, right] = skills[skill] ?? [0, 0]
        skills[skill] = [n + 1, right + (correct ? 1 : 0)]
        if (!card) continue
        const old = cards[card]
        if (!correct) cards[card] = { box: 0, due: today, wrong: (old?.wrong ?? 0) + 1 }
        // Chỉ lên hộp khi thẻ đã tới hạn, tránh làm đi làm lại trong ngày để "thuộc" giả.
        else if (old && old.due <= today) {
          const box = Math.min(old.box + 1, INTERVALS.length)
          cards[card] = { ...old, box, due: addDays(today, INTERVALS[box - 1]!) }
        }
      }
      const right = action.results.filter((r) => r.correct).length
      return { ...state, cards, days: withDay({ ...log, skills, answers: log.answers + action.results.length, correct: log.correct + right }) }
    }
    case 'finish': {
      const { type: _, ...entry } = action
      const day = action.kind === 'review' ? { ...log, reviewed: true } : log
      return { ...state, days: withDay(day), history: [{ date: today, ...entry }, ...state.history].slice(0, HISTORY_LIMIT) }
    }
    case 'draft':
      return { ...state, drafts: { ...state.drafts, [action.id]: action.text } }
    case 'reset':
      return EMPTY
  }
}

/** Chuỗi ngày học liên tiếp. Hôm nay chưa học thì chuỗi tính tới hôm qua vẫn còn. */
export function streak(days: Progress['days'], today: string) {
  const checkedIn = today in days
  let current = 0
  for (let day = checkedIn ? today : addDays(today, -1); day in days; day = addDays(day, -1)) current++
  let best = 0
  let run = 0
  let previous = ''
  for (const day of Object.keys(days).sort()) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  return { current, best, checkedIn }
}

export type Status = 'done' | 'doing' | 'new'
export const statusOf = (state: Progress, id: string): Status => (id in state.learned ? 'done' : state.parts[id]?.length ? 'doing' : 'new')

export const DAILY_CHAPTERS = 2

/**
 * Chương cho buổi học tới: mỗi bài (chủ đề) còn dở góp một chương chưa học đầu tiên, lấy vài bài
 * đầu lộ trình. Nhờ vậy một buổi đổi gió qua nhiều chủ đề mà vẫn đi từ dễ lên khó.
 */
export const dailyPicks = (state: Progress): Lesson[] => {
  const firsts = TOPICS.flatMap((t) => t.chapters.find((c) => !(c.id in state.learned)) ?? [])
  // Nội dung học dở (đã lưu bước) học trước, kể cả khi bài của nó nằm sau trong lộ trình.
  const started = firsts.filter((c) => state.steps?.[c.id])
  return [...started, ...firsts.filter((c) => !started.includes(c))].slice(0, DAILY_CHAPTERS)
}

export const todaySession = (state: Progress, today: string) => (state.session?.date === today ? state.session : null)

/** Đủ 10 từ của ngày (từ mới, hoặc từ bất kỳ khi đã đi hết kho). */
export const wordsDone = (state: Progress, today: string) => (state.days[today]?.words ?? 0) >= NEW_WORDS

export function sessionFinished(state: Progress, today: string) {
  const session = todaySession(state, today)
  return !!session && session.chapters.every((id) => id in state.learned) && (session.round > 1 || wordsDone(state, today))
}

/** Điểm các phần đã làm của một chương; null nếu chưa làm bài nào. */
export function chapterScore(state: Progress, id: string): number | null {
  const [correct, total] = Object.values(state.scores[id] ?? {}).reduce(([c, t], [a, b]) => [c + a, t + b], [0, 0])
  return total ? correct / total : null
}

/** Chương đã đánh dấu học mà làm còn yếu: nên học lại. */
export const shakyChapter = (state: Progress): Lesson | null =>
  PATH.filter((l) => l.id in state.learned && (chapterScore(state, l.id) ?? 1) < 0.6).sort((a, b) => chapterScore(state, a.id)! - chapterScore(state, b.id)!)[0] ?? null

/** Hai việc của hôm nay: ôn tập và học bài mới. */
export function plan(state: Progress, today: string) {
  const log = state.days[today]
  const session = todaySession(state, today)
  const upcoming = dailyPicks(state)
  /** Chương của buổi đang có; chưa mở buổi nào thì là những chương sẽ học. */
  const chapters = session ? session.chapters.flatMap((id) => LESSONS.find((l) => l.id === id) ?? []) : upcoming
  const ticked = chapters.filter((l) => l.id in state.learned).length
  const finished = sessionFinished(state, today)
  /** Buổi đầu ngày có thêm chặng từ mới. */
  const withWords = !session || session.round === 1
  return {
    chapters,
    ticked,
    /** Chương của buổi kế tiếp, để mời học thêm. */
    upcoming,
    started: !!session,
    finished,
    withWords,
    wordsDone: wordsDone(state, today),
    bonus: (session?.round ?? 0) > 1,
    /** Bài học hôm nay đã xong; đang học thêm thì vẫn là đã xong. */
    lessonDone: !!session && (session.round > 1 || finished),
    reviewed: !!log?.reviewed,
    /** Chưa học gì từ trước thì chưa có gì để ôn. */
    reviewable: Object.keys(state.cards).length > 0,
    words: log?.words ?? 0
  }
}

export const dueCards = (state: Progress, today: string) =>
  Object.entries(state.cards)
    .filter(([, card]) => card.due <= today)
    .sort(([, a], [, b]) => a.due.localeCompare(b.due) || a.box - b.box)
    .map(([id]) => id)

/** Tỉ lệ đúng theo kỹ năng trong `span` ngày tính tới hôm nay. */
export function skillStats(days: Progress['days'], today: string, span: number) {
  const from = addDays(today, 1 - span)
  const totals = Object.fromEntries(Object.keys(SKILLS).map((s) => [s, [0, 0]])) as Record<Skill, [number, number]>
  for (const [day, log] of Object.entries(days)) {
    if (day < from || day > today) continue
    for (const [skill, [n, right]] of Object.entries(log.skills ?? {}) as [Skill, [number, number]][]) {
      totals[skill][0] += n
      totals[skill][1] += right
    }
  }
  return totals
}

/** Những thẻ sai nhiều nhất mà chưa nhớ chắc. */
export const weakCards = (state: Progress, limit = 20) =>
  Object.entries(state.cards)
    .filter(([, c]) => (c.wrong ?? 0) > 0 && c.box < INTERVALS.length - 2)
    .sort(([, a], [, b]) => (b.wrong ?? 0) - (a.wrong ?? 0) || a.box - b.box)
    .slice(0, limit)
    .map(([id]) => id)
