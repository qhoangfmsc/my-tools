import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { NewQuestion } from '../shared/api'
import type { SiteId, TrackedStage } from '../shared/posts'
import { DEFAULT_SEARCH, DEFAULT_SETTINGS, LEVELS, NO_MAIL, type BrowseEvent, type Cv, type Group, type JobSettings, type Level, type MailState, type Note, type Post, type Question, type Report, type SearchResult, type SearchSettings, type Topic } from '../shared/types'
import { api } from './api'

export type View = 'find' | 'analysis' | 'applications' | 'practice' | 'notes'
/** A special entry in the Review tab: gathers every starred question. */
export const STARRED = 'starred'

interface State {
  view: View
  settings: JobSettings
  search: SearchSettings
  /** Outcome of the last search run from this screen. */
  found: SearchResult | null
  posts: Post[]
  cvs: Cv[]
  reports: Report[]
  topics: Topic[]
  questions: Question[]
  notes: Note[]
  /** null: on the CV + JD entry screen. */
  reportId: string | null
  mail: MailState
  /** The data has been read once. */
  ready: boolean
  /** The criteria screen is open on the Find tab. */
  setup: boolean
  /** Latest news from the browsing window. */
  browsing: BrowseEvent | null
  /** The job post shown in the popup on the Find or Applications tab. */
  postId: string | null
  topicId: string
  level: Level
  /** Work in progress, by key; still there after switching tabs and coming back. */
  pending: Record<string, boolean>
  jd: string

  init(): Promise<void>
  set(patch: Partial<State>): void
  back(): boolean
  updateSettings(patch: Partial<JobSettings>): Promise<void>
  /** Reads posts again: the daily search adds some while the screen is closed. */
  refreshPosts(): Promise<void>
  updateSearch(patch: Partial<Omit<SearchSettings, 'lastRunAt'>>): Promise<boolean>
  runSearch(): Promise<void>
  openPost(id: string): void
  starPost(id: string, starred: boolean): Promise<void>
  /** True when the sign-in worked; the alerts are then read right away. */
  connectMail(client: { id: string; secret: string } | null): Promise<boolean>
  disconnectMail(): Promise<void>
  browse(site: SiteId, keyword: string, signIn: boolean): Promise<void>
  /** Opens a posting in the browsing window to read its description. */
  fetchJd(id: string): Promise<void>
  setStage(id: string, stage: TrackedStage | 'hidden'): Promise<void>
  analyzePost(id: string): Promise<void>
  /** Starts tracking the application for an analysis made from a pasted JD. */
  track(reportId: string): Promise<void>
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
  saveNote(id: string | null, content: string, postId?: string): Promise<boolean>
  deleteNote(id: string): Promise<void>
  noteToQuestions(id: string): Promise<void>
}

export const useJobSearch = create<State>((set, get) => {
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
    view: 'find', settings: DEFAULT_SETTINGS, search: DEFAULT_SEARCH, found: null, posts: [], cvs: [], reports: [], topics: [], questions: [], notes: [],
    reportId: null, postId: null, browsing: null, mail: NO_MAIL, ready: false, setup: false, topicId: STARRED, level: 'junior', pending: {}, jd: '',

    async init() {
      const [settings, search, posts, cvs, reports, topics, questions, notes] = await Promise.all([
        api.settings.get(), api.search.get(), api.posts.list(), api.cvs.list(), api.reports.list(), api.topics.list(), api.questions.list(), api.notes.list()
      ])
      set({ settings, search, posts, cvs, reports, topics, questions, notes, topicId: topics[0]?.id ?? STARRED, mail: await api.mail.get(), ready: true })
      api.browser.onEvent((browsing) => {
        set({ browsing })
        void get().refreshPosts()
      })
    },
    set: (patch) => set(patch),
    back() {
      const { view, reportId, postId, setup } = get()
      if (view === 'find' && setup && !postId) set({ setup: false })
      else if (view === 'analysis' && reportId) set({ reportId: null })
      else if ((view === 'find' || view === 'applications') && postId) set({ postId: null })
      else return false
      return true
    },
    async refreshPosts() {
      try {
        const [posts, search, mail] = await Promise.all([api.posts.list(), api.search.get(), api.mail.get()])
        set({ posts, search, mail, ready: true })
      } catch (error) {
        reportError(error)
      }
    },
    async updateSearch(patch) {
      try {
        set({ search: await api.search.update(patch) })
        return true
      } catch (error) {
        reportError(error)
        return false
      }
    },
    starPost: async (id, starred) => void (await run(`star:${id}`, async () => {
      await api.posts.star(id, starred)
      set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, starred, seen: true } : p)) }))
    })),
    runSearch: async () => void (await run('search', async () => {
      set({ found: null })
      const found = await api.search.run()
      set({ found })
      await get().refreshPosts()
    })),
    openPost(id) {
      set({ postId: id })
      if (get().posts.find((p) => p.id === id)?.seen !== false) return
      set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, seen: true } : p)) }))
      api.posts.seen(id).catch(reportError)
    },
    connectMail: async (client) => {
      const done = await run('mail', async () => set({ mail: await api.mail.connect(client) }))
      // Not connected after all when the user cancelled.
      const connected = done && !!get().mail.address && !get().mail.rejected
      if (connected) void get().runSearch()
      return connected
    },
    disconnectMail: async () => void (await run('mail', async () => set({ mail: await api.mail.disconnect() }))),
    browse: async (site, keyword, signIn) => void (await run(`browse:${site}`, () => api.browser.open(site, keyword, signIn))),
    fetchJd: async (id) => void (await run(`jd:${id}`, () => api.browser.openPost(id))),
    setStage: async (id, stage) => void (await run(`post:${id}`, async () => {
      const post = await api.posts.stage(id, stage)
      set((s) => stage === 'hidden'
        ? { posts: s.posts.filter((p) => p.id !== id), postId: s.postId === id ? null : s.postId }
        : { posts: s.posts.map((p) => (p.id === id ? post : p)) })
    })),
    analyzePost: async (id) => void (await run(`post:${id}`, async () => {
      const report = await api.posts.analyze(id)
      const topics = await api.topics.list()
      set((s) => ({ reports: [report, ...s.reports], topics, reportId: report.id, view: 'analysis' }))
    })),
    track: async (reportId) => void (await run(`job:${reportId}`, async () => {
      const { post, report } = await api.posts.track(reportId)
      set((s) => ({
        posts: [post, ...s.posts.filter((p) => p.id !== post.id)], reports: s.reports.map((r) => (r.id === reportId ? report : r)),
        postId: post.id, view: 'applications'
      }))
    })),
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
      const report = await api.reports.analyze(get().jd)
      const topics = await api.topics.list()
      set((s) => ({ reports: [report, ...s.reports], reportId: report.id, topics, jd: '' }))
    })),
    reanalyze: async (id) => void (await run(`job:${id}`, async () => {
      const report = await api.reports.reanalyze(id)
      const topics = await api.topics.list()
      set((s) => ({ reports: s.reports.map((r) => (r.id === id ? report : r)), topics }))
    })),
    deleteJob: async (id) => void (await run(`job:${id}`, async () => {
      await api.reports.delete(id)
      set((s) => ({ reports: s.reports.filter((r) => r.id !== id), reportId: null }))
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
      const added = await api.questions.generate(topicId, level, get().reportId ?? get().reports[0]?.id ?? null)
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

    saveNote: (id, content, postId = '') => run(`save:${id ?? `new${postId}`}`, async () => {
      const note = await api.notes.save(id, content, postId)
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
