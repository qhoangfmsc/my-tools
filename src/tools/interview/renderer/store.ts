import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { NewQuestion } from '../shared/api'
import { DEFAULT_SETTINGS, LEVELS, type Cv, type Group, type InterviewSettings, type Job, type Level, type Note, type Question, type Topic } from '../shared/types'
import { api } from './api'

export type View = 'analysis' | 'practice' | 'notes'
/** A special entry in the Review tab: gathers every starred question. */
export const STARRED = 'starred'

interface State {
  view: View
  settings: InterviewSettings
  cvs: Cv[]
  jobs: Job[]
  topics: Topic[]
  questions: Question[]
  notes: Note[]
  /** null: on the CV + JD entry screen. */
  jobId: string | null
  topicId: string
  level: Level
  /** Work in progress, by key; still there after switching tabs and coming back. */
  pending: Record<string, boolean>
  jd: string

  init(): Promise<void>
  set(patch: Partial<State>): void
  back(): boolean
  updateSettings(patch: Partial<InterviewSettings>): Promise<void>
  uploadCv(): Promise<void>
  selectCv(id: string, selected: boolean): Promise<void>
  previewCv(id: string): Promise<void>
  deleteCv(id: string): Promise<void>
  analyze(): Promise<void>
  reanalyze(id: string): Promise<void>
  deleteJob(id: string): Promise<void>
  /** Opens a topic; a topic with no questions yet gets all three levels written at once. */
  openTopic(name: string): void
  addTopic(name: string, group: Group): Promise<boolean>
  deleteTopic(id: string): Promise<void>
  generate(topicId: string, level: Level): Promise<void>
  generateAll(topicId: string): void
  addQuestion(input: NewQuestion): Promise<boolean>
  star(id: string, starred: boolean): Promise<void>
  deleteQuestion(id: string): Promise<void>
  saveNote(id: string | null, content: string): Promise<boolean>
  deleteNote(id: string): Promise<void>
  noteToQuestions(id: string): Promise<void>
}

export const useInterview = create<State>((set, get) => {
  /** Runs one job: blocks duplicate clicks, shows a spinner, reports errors. */
  const run = async (key: string, work: () => Promise<void>) => {
    if (get().pending[key]) return false
    set((s) => ({ pending: { ...s.pending, [key]: true } }))
    try {
      await work()
      return true
    } catch (error) {
      reportError(error)
      return false
    } finally {
      set((s) => ({ pending: { ...s.pending, [key]: false } }))
    }
  }

  return {
    view: 'analysis', settings: DEFAULT_SETTINGS, cvs: [], jobs: [], topics: [], questions: [], notes: [],
    jobId: null, topicId: STARRED, level: 'junior', pending: {}, jd: '',

    async init() {
      const [settings, cvs, jobs, topics, questions, notes] = await Promise.all([
        api.settings.get(), api.cvs.list(), api.jobs.list(), api.topics.list(), api.questions.list(), api.notes.list()
      ])
      set({ settings, cvs, jobs, topics, questions, notes, topicId: topics[0]?.id ?? STARRED })
    },
    set: (patch) => set(patch),
    back() {
      if (get().view !== 'analysis' || !get().jobId) return false
      set({ jobId: null })
      return true
    },
    async updateSettings(patch) {
      try {
        set({ settings: await api.settings.update(patch) })
      } catch (error) {
        reportError(error)
      }
    },

    uploadCv: async () => void (await run('upload', async () => {
      const { added, errors } = await api.cvs.upload()
      set((s) => ({ cvs: [...s.cvs, ...added] }))
      if (errors.length) reportError(errors.join('\n'))
    })),
    selectCv: async (id, selected) => void (await run(`cv:${id}`, async () => {
      await api.cvs.select(id, selected)
      set((s) => ({ cvs: s.cvs.map((c) => (c.id === id ? { ...c, selected } : c)) }))
    })),
    previewCv: async (id) => void (await run(`preview:${id}`, () => api.cvs.preview(id))),
    deleteCv: async (id) => void (await run(`cv:${id}`, async () => {
      await api.cvs.delete(id)
      set((s) => ({ cvs: s.cvs.filter((c) => c.id !== id) }))
    })),

    analyze: async () => void (await run('analyze', async () => {
      const job = await api.jobs.analyze(get().jd)
      const topics = await api.topics.list()
      set((s) => ({ jobs: [job, ...s.jobs], jobId: job.id, topics, jd: '' }))
    })),
    reanalyze: async (id) => void (await run(`job:${id}`, async () => {
      const job = await api.jobs.reanalyze(id)
      const topics = await api.topics.list()
      set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? job : j)), topics }))
    })),
    deleteJob: async (id) => void (await run(`job:${id}`, async () => {
      await api.jobs.delete(id)
      set((s) => ({ jobs: s.jobs.filter((j) => j.id !== id), jobId: null }))
    })),

    openTopic(title) {
      const topic = get().topics.find((t) => t.name === title)
      if (!topic) return reportError('Chủ đề này đã bị xóa khỏi kho ôn tập')
      set({ view: 'practice', topicId: topic.id, level: 'junior' })
      if (!get().questions.some((q) => q.topicId === topic.id)) get().generateAll(topic.id)
    },
    addTopic: (title, group) => run('topic:new', async () => {
      const topic = await api.topics.add(title, group)
      set((s) => ({ topics: s.topics.some((t) => t.id === topic.id) ? s.topics : [...s.topics, topic] }))
      get().openTopic(topic.name)
    }),
    deleteTopic: async (id) => void (await run(`topic:${id}`, async () => {
      await api.topics.delete(id)
      set((s) => ({ topics: s.topics.filter((t) => t.id !== id), questions: s.questions.filter((q) => q.topicId !== id), topicId: STARRED }))
    })),

    generate: async (topicId, level) => void (await run(`gen:${topicId}:${level}`, async () => {
      const added = await api.questions.generate(topicId, level, get().jobId ?? get().jobs[0]?.id ?? null)
      set((s) => ({ questions: [...s.questions, ...added] }))
    })),
    generateAll(topicId) {
      for (const { id } of LEVELS) void get().generate(topicId, id)
    },
    addQuestion: (input) => run(`add:${input.topicId}`, async () => {
      const question = await api.questions.add(input)
      set((s) => ({ questions: [...s.questions, question] }))
    }),
    star: async (id, starred) => void (await run(`star:${id}`, async () => {
      await api.questions.star(id, starred)
      set((s) => ({ questions: s.questions.map((q) => (q.id === id ? { ...q, starred } : q)) }))
    })),
    deleteQuestion: async (id) => void (await run(`question:${id}`, async () => {
      await api.questions.delete(id)
      set((s) => ({ questions: s.questions.filter((q) => q.id !== id) }))
    })),

    saveNote: (id, content) => run(`save:${id ?? 'new'}`, async () => {
      const note = await api.notes.save(id, content)
      set((s) => ({ notes: id ? s.notes.map((n) => (n.id === id ? note : n)) : [note, ...s.notes] }))
    }),
    deleteNote: async (id) => void (await run(`note:${id}`, async () => {
      await api.notes.delete(id)
      set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }))
    })),
    noteToQuestions: async (id) => void (await run(`note:${id}`, async () => {
      const result = await api.notes.toQuestions(id)
      const first = result.questions[0]!
      set((s) => ({ topics: result.topics, questions: [...s.questions, ...result.questions], topicId: first.topicId, level: first.level, view: 'practice' }))
    }))
  }
})
