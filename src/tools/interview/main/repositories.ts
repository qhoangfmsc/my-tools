import { db } from '../../../core/main/database/client'
import type { Analysis, Cv, Group, Job, Kind, Level, Note, Question, Topic } from '../shared/types'

export type CvText = { name: string; text: string }

const toCv = (r: any): Cv => ({ id: r.id, name: r.name, selected: r.selected })
const toJob = (r: any): Job => ({
  id: r.id, title: r.title, jdText: r.jdText, sourceUrl: r.sourceUrl, cvNames: (r.cvs as CvText[]).map((c) => c.name),
  analysis: r.analysis, createdAt: r.createdAt.toISOString()
})
const toTopic = (r: any): Topic => ({ id: r.id, name: r.name, group: r.group })
const toQuestion = (r: any): Question => ({
  id: r.id, topicId: r.topicId, level: r.level, kind: r.kind, question: r.question, answer: r.answer, say: r.say,
  starred: r.starred, manual: r.manual, fromNote: r.fromNote
})
const toNote = (r: any): Note => ({ id: r.id, content: r.content, createdAt: r.createdAt.toISOString() })

export const cvs = {
  list: async () => (await db().interviewCv.findMany({ orderBy: { createdAt: 'asc' } })).map(toCv),
  selected: async (): Promise<CvText[]> =>
    (await db().interviewCv.findMany({ where: { selected: true }, orderBy: { createdAt: 'asc' } })).map((r) => ({ name: r.name, text: r.text })),
  count: () => db().interviewCv.count(),
  create: async (data: { name: string; file: string; text: string }) => toCv(await db().interviewCv.create({ data })),
  file: async (id: string) => await db().interviewCv.findUniqueOrThrow({ where: { id }, select: { name: true, file: true } }),
  select: async (id: string, selected: boolean) => void (await db().interviewCv.update({ where: { id }, data: { selected } })),
  delete: async (id: string) => await db().interviewCv.delete({ where: { id }, select: { file: true } })
}

export const jobs = {
  list: async () => (await db().interviewJob.findMany({ orderBy: { createdAt: 'desc' } })).map(toJob),
  async source(id: string) {
    const r = await db().interviewJob.findUniqueOrThrow({ where: { id } })
    return { jdText: r.jdText, sourceUrl: r.sourceUrl, cvs: r.cvs as unknown as CvText[] }
  },
  async save(id: string | null, input: { title: string; jdText: string; sourceUrl: string; cvs: CvText[]; analysis: Analysis }) {
    const data = { ...input, cvs: input.cvs as any, analysis: input.analysis as any }
    return toJob(id ? await db().interviewJob.update({ where: { id }, data }) : await db().interviewJob.create({ data }))
  },
  delete: async (id: string) => void (await db().interviewJob.delete({ where: { id } }))
}

export const topics = {
  list: async () => (await db().interviewTopic.findMany({ orderBy: { createdAt: 'asc' } })).map(toTopic),
  get: async (id: string) => toTopic(await db().interviewTopic.findUniqueOrThrow({ where: { id } })),
  /** Cùng tên (không phân biệt hoa thường) thì dùng lại, để các JD không đẻ ra chủ đề trùng. */
  async ensure(name: string, group: Group) {
    const wanted = name.trim().toLocaleLowerCase('vi')
    const found = (await this.list()).find((t) => t.name.toLocaleLowerCase('vi') === wanted)
    return found ?? toTopic(await db().interviewTopic.create({ data: { name: name.trim(), group } }))
  },
  delete: async (id: string) => void (await db().interviewTopic.delete({ where: { id } }))
}

export type QuestionInput = {
  topicId: string; level: Level; question: string; answer: string
  kind?: Kind; say?: string; manual?: boolean; fromNote?: boolean
}

export const questions = {
  list: async () => (await db().interviewQuestion.findMany({ orderBy: { createdAt: 'asc' } })).map(toQuestion),
  of: async (topicId: string) => (await db().interviewQuestion.findMany({ where: { topicId }, orderBy: { createdAt: 'asc' } })).map(toQuestion),
  async add(items: QuestionInput[]) {
    return (await db().$transaction(items.map((data) => db().interviewQuestion.create({ data })))).map(toQuestion)
  },
  star: async (id: string, starred: boolean) => void (await db().interviewQuestion.update({ where: { id }, data: { starred } })),
  delete: async (id: string) => void (await db().interviewQuestion.delete({ where: { id } }))
}

export const notes = {
  list: async () => (await db().interviewNote.findMany({ orderBy: { createdAt: 'desc' } })).map(toNote),
  get: async (id: string) => toNote(await db().interviewNote.findUniqueOrThrow({ where: { id } })),
  save: async (id: string | null, content: string) =>
    toNote(id ? await db().interviewNote.update({ where: { id }, data: { content } }) : await db().interviewNote.create({ data: { content } })),
  delete: async (id: string) => void (await db().interviewNote.delete({ where: { id } }))
}
