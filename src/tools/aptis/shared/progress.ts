/** The whole study progress and the rules for changing it. Pure functions: main saves it, tests run without Electron. */
import { dateKey } from '../../../core/shared/date'
import { LESSONS, type Lesson } from './content'
import { PATH, TOPICS } from './content/path'
import { NEW_WORDS } from './words'

/** Leitner box: remembering correctly spaces the next review further out (days). */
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

interface Card { box: number; due: string; wrong?: number }
interface DayLog {
  lessons: string[]
  minutes: number
  answers: number
  correct: number
  words?: number
  reviewed?: boolean
  /** Chapters of the daily lessons finished during the day. */
  daily?: string[]
  /** Per skill: [number of questions, number correct]. */
  skills?: Partial<Record<Skill, [number, number]>>
}
export type QuizKind = 'review' | 'practice' | 'exam' | 'words' | 'talk'
/** `total` of 0: a writing or speaking practice session that is not graded right/wrong. `level`: the level the AI estimates. */
interface QuizLog { date: string; kind: QuizKind; label: string; correct: number; total: number; level?: string }

export interface Progress {
  learned: Record<string, string>
  cards: Record<string, Card>
  days: Record<string, DayLog>
  history: QuizLog[]
  drafts: Record<string, string>
  /** The parts finished for each chapter. */
  parts: Record<string, string[]>
  /** Result of the most recent attempt at each part: [correct, number of questions]. */
  scores: Record<string, Record<string, [number, number]>>
  /** The current new-lesson session: a few small chapters taken from a few different lessons; the first session of a day includes new words. */
  session: DailySession | null
  /** The step a half-done piece of content is at (a chapter, or `words:<day>`), so it reopens at the right place. */
  steps?: Record<string, number>
}

/** `round` 1 is today's lesson, 2 and up is extra study. */
interface DailySession { date: string; chapters: string[]; round: number }

export const EMPTY: Progress = { learned: {}, cards: {}, days: {}, history: [], drafts: {}, parts: {}, scores: {}, session: null }

export interface Answer { card: string; correct: boolean; skill: Skill }

export type Action =
  | { type: 'lesson'; id: string; done: boolean; cards: string[]; minutes: number }
  /** `review`: a round with already-learned words (the new-word pool ran out, or topped up to ten): still counts as studied that day. */
  | { type: 'words'; cards: string[]; review?: boolean }
  | { type: 'part'; id: string; part: string; correct?: number; total?: number }
  /** Remembers which step the current content is at; `at` equal to 0 clears it. */
  | { type: 'step'; id: string; at: number }
  /** Opens the session: if in progress keep it, if done or a new day arrange new chapters. */
  | { type: 'session' }
  | { type: 'answer'; results: Answer[] }
  | { type: 'finish'; kind: QuizKind; label: string; correct: number; total: number; level?: string }
  | { type: 'draft'; id: string; text: string }
  | { type: 'reset' }

export { dateKey }

export function addDays(day: string, n: number): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

const withoutStep = (steps: Progress['steps'], id: string) => Object.fromEntries(Object.entries(steps ?? {}).filter(([key]) => key !== id))
const blankDay = (): DayLog => ({ lessons: [], minutes: 0, answers: 0, correct: 0 })

/** Puts new cards into the review schedule; cards already present (answered wrong before) keep their schedule. */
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
      // The "words:<day>" step of earlier days is no longer used.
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
      // Pressing the same round again does not count twice.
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
        // Only moves up a box when the card is due, to avoid redoing it all day to fake "memorising".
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

/** Streak of consecutive study days. If nothing is studied today the streak counted up to yesterday still holds. */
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

const DAILY_CHAPTERS = 2

/**
 * Chapters for the next session: each lesson (topic) still in progress contributes its first unlearned chapter, taking a few lessons
 * from the start of the path. That way a session changes scenery across many topics yet still goes from easy to hard.
 */
export const dailyPicks = (state: Progress): Lesson[] => {
  const firsts = TOPICS.flatMap((t) => t.chapters.find((c) => !(c.id in state.learned)) ?? [])
  // Half-done content (step saved) is studied first, even when its lesson sits later in the path.
  const started = firsts.filter((c) => state.steps?.[c.id])
  return [...started, ...firsts.filter((c) => !started.includes(c))].slice(0, DAILY_CHAPTERS)
}

const todaySession = (state: Progress, today: string) => (state.session?.date === today ? state.session : null)

/** The full 10 words of the day (new words, or any words once the store is exhausted). */
export const wordsDone = (state: Progress, today: string) => (state.days[today]?.words ?? 0) >= NEW_WORDS

export function sessionFinished(state: Progress, today: string) {
  const session = todaySession(state, today)
  return !!session && session.chapters.every((id) => id in state.learned) && (session.round > 1 || wordsDone(state, today))
}

/** Scores of the parts done in a chapter; null if none done. */
export function chapterScore(state: Progress, id: string): number | null {
  const [correct, total] = Object.values(state.scores[id] ?? {}).reduce(([c, t], [a, b]) => [c + a, t + b], [0, 0])
  return total ? correct / total : null
}

/** A chapter marked learned but done weakly: should be studied again. */
export const shakyChapter = (state: Progress): Lesson | null =>
  PATH.filter((l) => l.id in state.learned && (chapterScore(state, l.id) ?? 1) < 0.6).sort((a, b) => chapterScore(state, a.id)! - chapterScore(state, b.id)!)[0] ?? null

/** Today's two jobs: review and learn something new. */
export function plan(state: Progress, today: string) {
  const log = state.days[today]
  const session = todaySession(state, today)
  const upcoming = dailyPicks(state)
  /** Chapters of the current session; if none is open, the chapters that will be studied. */
  const chapters = session ? session.chapters.flatMap((id) => LESSONS.find((l) => l.id === id) ?? []) : upcoming
  const ticked = chapters.filter((l) => l.id in state.learned).length
  const finished = sessionFinished(state, today)
  /** The first session of the day gets an extra new-words stage. */
  const withWords = !session || session.round === 1
  return {
    chapters,
    ticked,
    /** Chapters of the next session, to invite studying more. */
    upcoming,
    started: !!session,
    finished,
    withWords,
    wordsDone: wordsDone(state, today),
    bonus: (session?.round ?? 0) > 1,
    /** Today's lesson is done; studying extra still counts as done. */
    lessonDone: !!session && (session.round > 1 || finished),
    reviewed: !!log?.reviewed,
    /** If nothing was ever studied there is nothing to review. */
    reviewable: Object.keys(state.cards).length > 0,
    words: log?.words ?? 0
  }
}

export const dueCards = (state: Progress, today: string) =>
  Object.entries(state.cards)
    .filter(([, card]) => card.due <= today)
    .sort(([, a], [, b]) => a.due.localeCompare(b.due) || a.box - b.box)
    .map(([id]) => id)

/** Correct rate per skill over the `span` days up to today. */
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

/** The cards missed most that are not yet firmly remembered. */
export const weakCards = (state: Progress, limit = 20) =>
  Object.entries(state.cards)
    .filter(([, c]) => (c.wrong ?? 0) > 0 && c.box < INTERVALS.length - 2)
    .sort(([, a], [, b]) => (b.wrong ?? 0) - (a.wrong ?? 0) || a.box - b.box)
    .slice(0, limit)
    .map(([id]) => id)
