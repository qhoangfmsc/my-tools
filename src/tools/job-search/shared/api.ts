import type { SiteId, TrackedStage } from './posts'
import type { BrowseEvent, Cv, Group, JobSettings, Level, MailState, Note, Post, Question, Report, SearchResult, SearchSettings, Topic } from './types'

export type NewQuestion = { topicId: string; level: Level; question: string; answer: string }

export interface JobSearchApi {
  cvs: {
    list(): Promise<Cv[]>
    /** Opens a picker (multiple files allowed). `errors` are the files that could not be read. */
    upload(): Promise<{ added: Cv[]; errors: string[] }>
    select(id: string, selected: boolean): Promise<void>
    preview(id: string): Promise<void>
    delete(id: string): Promise<void>
  }
  search: {
    get(): Promise<SearchSettings>
    update(patch: Partial<Omit<SearchSettings, 'lastRunAt'>>): Promise<SearchSettings>
    /** Asks every chosen site for every keyword now. */
    run(): Promise<SearchResult>
  }
  browser: {
    /** Whether the window already holds a session on that site. */
    signedIn(site: SiteId): Promise<boolean>
    /** Opens the site's search for the keyword in the app's own window; jobs on the pages shown there are added. */
    open(site: SiteId, keyword: string, signIn: boolean): Promise<void>
    /** Opens one posting there, to get its description. */
    openPost(id: string): Promise<void>
    onEvent(listener: (event: BrowseEvent) => void): () => void
  }
  mail: {
    get(): Promise<MailState>
    /** `password` is a Google app password, not the account password. */
    /** Signs in with Google in the browser; null uses the client saved before. */
    connect(client: { id: string; secret: string } | null): Promise<MailState>
    cancel(): Promise<void>
    disconnect(): Promise<MailState>
  }
  posts: {
    /** Every post except the dismissed ones, newest first. */
    list(): Promise<Post[]>
    seen(id: string): Promise<void>
    star(id: string, starred: boolean): Promise<void>
    /** `hidden` dismisses the post. */
    stage(id: string, stage: TrackedStage | 'hidden'): Promise<Post>
    /** Compares the post with the chosen CVs. */
    analyze(id: string): Promise<Report>
    /** Starts tracking the job of an analysis made from a pasted JD or link. */
    track(reportId: string): Promise<{ post: Post; report: Report }>
  }
  reports: {
    list(): Promise<Report[]>
    /** `jd` is the JD content or a job-posting link. */
    analyze(jd: string): Promise<Report>
    /** Re-analyses the same JD with the chosen CV and the latest notes. */
    reanalyze(id: string): Promise<Report>
    delete(id: string): Promise<void>
  }
  topics: {
    list(): Promise<Topic[]>
    add(name: string, group: Group): Promise<Topic>
    delete(id: string): Promise<void>
  }
  questions: {
    list(): Promise<Question[]>
    generate(topicId: string, level: Level, reportId: string | null): Promise<Question[]>
    /** A question added by hand; if the answer is left empty the AI writes it. */
    add(input: NewQuestion): Promise<Question>
    star(id: string, starred: boolean): Promise<void>
    delete(id: string): Promise<void>
  }
  notes: {
    list(): Promise<Note[]>
    save(id: string | null, content: string, postId: string): Promise<Note>
    delete(id: string): Promise<void>
    /** Writes questions from the notes; may produce new topics. */
    toQuestions(id: string): Promise<{ topics: Topic[]; questions: Question[] }>
  }
  settings: {
    get(): Promise<JobSettings>
    update(patch: Partial<JobSettings>): Promise<JobSettings>
  }
}
