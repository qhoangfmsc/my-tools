import type { Cv, Group, InterviewSettings, Job, Level, Note, Question, Topic } from './types'

export type NewQuestion = { topicId: string; level: Level; question: string; answer: string }

export interface InterviewApi {
  cvs: {
    list(): Promise<Cv[]>
    /** Opens a picker (multiple files allowed). `errors` are the files that could not be read. */
    upload(): Promise<{ added: Cv[]; errors: string[] }>
    select(id: string, selected: boolean): Promise<void>
    preview(id: string): Promise<void>
    delete(id: string): Promise<void>
  }
  jobs: {
    list(): Promise<Job[]>
    /** `jd` is the JD content or a job-posting link. */
    analyze(jd: string): Promise<Job>
    /** Re-analyses the same JD with the chosen CV and the latest notes. */
    reanalyze(id: string): Promise<Job>
    delete(id: string): Promise<void>
  }
  topics: {
    list(): Promise<Topic[]>
    add(name: string, group: Group): Promise<Topic>
    delete(id: string): Promise<void>
  }
  questions: {
    list(): Promise<Question[]>
    generate(topicId: string, level: Level, jobId: string | null): Promise<Question[]>
    /** A question added by hand; if the answer is left empty the AI writes it. */
    add(input: NewQuestion): Promise<Question>
    star(id: string, starred: boolean): Promise<void>
    delete(id: string): Promise<void>
  }
  notes: {
    list(): Promise<Note[]>
    save(id: string | null, content: string): Promise<Note>
    delete(id: string): Promise<void>
    /** Writes questions from the notes; may produce new topics. */
    toQuestions(id: string): Promise<{ topics: Topic[]; questions: Question[] }>
  }
  settings: {
    get(): Promise<InterviewSettings>
    update(patch: Partial<InterviewSettings>): Promise<InterviewSettings>
  }
}
