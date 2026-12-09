import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { Material, PaperSets, ReviewItem, Skill4 } from '../shared/api'
import { lessonById, STAGES, type Lesson } from '../shared/content'
import { AI_COUNT, practiceMaterial } from '../shared/drill'
import { dateKey, EMPTY, type Action, type Progress, type QuizKind } from '../shared/progress'
import type { Question } from '../shared/quiz'
import { reviewRequest, tierOf } from '../shared/review'
import { api } from './api'

export type Tab = 'home' | 'path' | 'library' | 'exam' | 'progress'

export interface Topic { title: string; hints: string[] }

export type View =
  /** Study a whole chapter (self-study). */
  | { name: 'lesson'; id: string }
  /** The daily session: a few small chapters from a few lessons. */
  | { name: 'daily' }
  /** Review a chapter's content without taking the quiz. */
  | { name: 'chapter'; id: string }
  | { name: 'review' }
  | { name: 'talk'; topic: Topic | null }
  | { name: 'paper'; skill: Skill4; id: string }

export interface Session {
  key: number
  kind: QuizKind
  label: string
  questions: Question[]
  /** Timer for each question. */
  timed?: boolean
  /** Total time for the whole round (seconds): when time runs out the result is finalised. */
  budget?: number
  /** If present it is an exam: one shared timer (seconds), no right/wrong feedback midway. */
  limit?: number
}

interface State {
  progress: Progress
  today: string
  tab: Tab
  view: View | null
  /** The shelf currently open in the Library; null is the shelf-picking screen. */
  shelf: string | null
  session: Session | null
  papers: PaperSets
  init(): Promise<void>
  act(action: Action): Promise<void>
  go(tab: Tab): void
  open(view: View | null): void
  browse(shelf: string | null): void
  start(session: Omit<Session, 'key'>): void
  close(): void
  back(): boolean
  setPapers(papers: PaperSets): void
  /** Today's AI set; calling several times generates only once. */
  composeReview(): Promise<ReviewItem[]>
  /** Questions the AI wrote similar to a chapter; once per chapter per day. */
  composePractice(lesson: Lesson): Promise<ReviewItem[]>
  /** Questions the AI mixed from the chapters of a session. */
  composeMix(lessons: Lesson[]): Promise<ReviewItem[]>
}

let composing: { date: string; work: Promise<ReviewItem[]> } | null = null
const practising = new Map<string, Promise<ReviewItem[]>>()

/** Asks AI to write similar questions; once per course per day, on error the next time retries. */
function practise(chapter: string, title: string, stage: Lesson['stage'], material: Material[], current: string[]) {
  const key = `${dateKey()}|${chapter}`
  let work = practising.get(key)
  if (!work) {
    if (!material.length) return Promise.resolve([])
    const { progress } = useAptis.getState()
    const known = Object.keys(progress.learned).filter((id) => !current.includes(id)).slice(-30).flatMap((id) => lessonById.get(id)?.title ?? [])
    const found = STAGES.find((s) => s.id === stage)!
    const level = `Đúng tầm bài này (${found.label}: ${found.hint}); người học đang ở độ khó ${tierOf(progress).level}/5`
    work = api.ai.practice({ chapter, title, material, count: AI_COUNT, level, known })
    practising.set(key, work)
    work.catch(() => practising.delete(key))
  }
  return work
}

export const useAptis = create<State>((set, get) => ({
  progress: EMPTY, today: dateKey(), tab: 'home', view: null, shelf: null, session: null,
  papers: { reading: [], listening: [], writing: [], speaking: [] },

  async init() {
    set({ progress: await api.progress.get(), papers: await api.ai.papers(), today: dateKey() })
  },
  async act(action) {
    try {
      const progress = await api.progress.act(action)
      if (action.type === 'reset') {
        composing = null
        practising.clear()
        set({ papers: await api.ai.papers() })
      }
      set({ progress, today: dateKey() })
    } catch (error) {
      reportError(error)
    }
  },
  go: (tab) => set({ tab, view: null, shelf: null, session: null, today: dateKey() }),
  browse: (shelf) => set({ shelf }),
  open: (view) => set({ view, session: null, today: dateKey() }),
  start(session) {
    if (!session.questions.length) return reportError('Chưa có câu nào để làm')
    set({ session: { ...session, key: Date.now() } })
  },
  close: () => set({ session: null }),
  back() {
    const { session, view, shelf } = get()
    if (session) set({ session: null })
    else if (view) set({ view: null })
    else if (shelf) set({ shelf: shelf === 'dictionary' ? 'words' : null })
    else return false
    return true
  },
  setPapers: (papers) => set({ papers }),
  composePractice(lesson) {
    return practise(lesson.id, lesson.title, lesson.stage, practiceMaterial(lesson), [lesson.id])
  },
  composeMix(lessons) {
    if (!lessons.length) return Promise.resolve([])
    const each = Math.floor(24 / lessons.length)
    const material = lessons.flatMap((l) => practiceMaterial(l, Math.random, each))
    const ids = lessons.map((l) => l.id)
    return practise(`mix:${ids.join('+')}`.slice(0, 100), lessons.map((l) => l.title).join(' · ').slice(0, 200), lessons.at(-1)!.stage, material, ids)
  },
  composeReview() {
    const date = dateKey()
    if (composing?.date !== date) {
      const request = reviewRequest(get().progress, date)
      const work = request ? api.ai.review(request) : Promise.resolve([])
      composing = { date, work }
      // On error, the next time retries.
      work.catch(() => {
        if (composing?.work === work) composing = null
      })
    }
    return composing.work
  }
}))
