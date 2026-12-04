import type { Cv, Group, InterviewSettings, Job, Level, Note, Question, Topic } from './types'

export type NewQuestion = { topicId: string; level: Level; question: string; answer: string }

export interface InterviewApi {
  cvs: {
    list(): Promise<Cv[]>
    /** Mở hộp chọn (được nhiều file). `errors` là các file không đọc được. */
    upload(): Promise<{ added: Cv[]; errors: string[] }>
    select(id: string, selected: boolean): Promise<void>
    preview(id: string): Promise<void>
    delete(id: string): Promise<void>
  }
  jobs: {
    list(): Promise<Job[]>
    /** `jd` là nội dung JD hoặc một link tuyển dụng. */
    analyze(jd: string): Promise<Job>
    /** Phân tích lại cùng JD với CV đang chọn và ghi chép mới nhất. */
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
    /** Câu tự thêm; để trống đáp án thì AI soạn hộ. */
    add(input: NewQuestion): Promise<Question>
    star(id: string, starred: boolean): Promise<void>
    delete(id: string): Promise<void>
  }
  notes: {
    list(): Promise<Note[]>
    save(id: string | null, content: string): Promise<Note>
    delete(id: string): Promise<void>
    /** Soạn câu hỏi từ ghi chép; có thể sinh thêm chủ đề mới. */
    toQuestions(id: string): Promise<{ topics: Topic[]; questions: Question[] }>
  }
  settings: {
    get(): Promise<InterviewSettings>
    update(patch: Partial<InterviewSettings>): Promise<InterviewSettings>
  }
}
