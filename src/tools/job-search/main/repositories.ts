import type { JobCv, JobNote, JobPost, JobQuestion, JobReport, JobTopic, Prisma } from '@prisma/client'
import { db } from '../../../core/main/database/client'
import type { Stage, TrackedStage } from '../shared/posts'
import type { Analysis, Cv, Group, Kind, Level, Note, Post, Question, Report, Topic } from '../shared/types'
import type { Found } from './found'

export type CvText = { name: string; text: string }

const toCv = (r: JobCv): Cv => ({ id: r.id, name: r.name, selected: r.selected })
const toReport = (r: JobReport): Report => ({
  id: r.id, postId: r.postId, title: r.title, jdText: r.jdText, sourceUrl: r.sourceUrl, cvNames: (r.cvs as unknown as CvText[]).map((c) => c.name),
  analysis: r.analysis as unknown as Analysis, createdAt: r.createdAt.toISOString()
})
const toTopic = (r: JobTopic): Topic => ({ id: r.id, name: r.name, group: r.group as Group })
const toQuestion = (r: JobQuestion): Question => ({
  id: r.id, topicId: r.topicId, level: r.level as Level, kind: r.kind as Kind, question: r.question, answer: r.answer, say: r.say,
  starred: r.starred, manual: r.manual, fromNote: r.fromNote
})
const toNote = (r: JobNote): Note => ({ id: r.id, content: r.content, postId: r.postId, createdAt: r.createdAt.toISOString() })
const toPost = (r: JobPost): Post => ({
  id: r.id, source: r.source, url: r.url, title: r.title, company: r.company, location: r.location, salary: r.salary, jd: r.jd,
  postedAt: r.postedAt, keyword: r.keyword, stage: r.stage as Stage, seen: r.seen, starred: r.starred, appliedAt: r.appliedAt?.toISOString() ?? '',
  foundAt: r.foundAt.toISOString()
})

export const cvs = {
  list: async () => (await db().jobCv.findMany({ orderBy: { createdAt: 'asc' } })).map(toCv),
  selected: async (): Promise<CvText[]> =>
    (await db().jobCv.findMany({ where: { selected: true }, orderBy: { createdAt: 'asc' } })).map((r) => ({ name: r.name, text: r.text })),
  count: () => db().jobCv.count(),
  create: async (data: { name: string; file: string; text: string }) => toCv(await db().jobCv.create({ data })),
  file: async (id: string) => await db().jobCv.findUniqueOrThrow({ where: { id }, select: { name: true, file: true } }),
  select: async (id: string, selected: boolean) => void (await db().jobCv.update({ where: { id }, data: { selected } })),
  delete: async (id: string) => await db().jobCv.delete({ where: { id }, select: { file: true } })
}

export const reports = {
  list: async () => (await db().jobReport.findMany({ orderBy: { createdAt: 'desc' } })).map(toReport),
  async source(id: string) {
    const r = await db().jobReport.findUniqueOrThrow({ where: { id } })
    return { jdText: r.jdText, sourceUrl: r.sourceUrl, title: r.title, postId: r.postId, cvs: r.cvs as unknown as CvText[] }
  },
  async save(id: string | null, input: { title: string; jdText: string; sourceUrl: string; postId: string; cvs: CvText[]; analysis: Analysis }) {
    const data = { ...input, cvs: input.cvs as unknown as Prisma.InputJsonValue, analysis: input.analysis as unknown as Prisma.InputJsonValue }
    return toReport(id ? await db().jobReport.update({ where: { id }, data }) : await db().jobReport.create({ data }))
  },
  link: async (id: string, postId: string) => toReport(await db().jobReport.update({ where: { id }, data: { postId } })),
  delete: async (id: string) => void (await db().jobReport.delete({ where: { id } }))
}

/** The same job posted on two sites (or posted again) counts once; without a company the title alone says too little. */
const sameJob = (post: { key: string; title: string; company: string }) =>
  post.company ? `${post.title}|${post.company}`.toLocaleLowerCase('vi') : post.key

/** Every post is kept; the screen gets the newest ones plus everything the user marked or tracks. */
const SHOWN = 1500

export const posts = {
  async list() {
    const newest = await db().jobPost.findMany({ where: { stage: 'found', starred: false }, orderBy: { foundAt: 'desc' }, take: SHOWN })
    const kept = await db().jobPost.findMany({ where: { stage: { not: 'hidden' }, OR: [{ starred: true }, { stage: { not: 'found' } }] } })
    return [...newest, ...kept].sort((a, b) => b.foundAt.getTime() - a.foundAt.getTime()).map(toPost)
  },
  get: async (id: string) => toPost(await db().jobPost.findUniqueOrThrow({ where: { id } })),
  /** Adds the postings not seen before and says how many there were. */
  async addFound(items: (Found & { keyword: string })[]) {
    const known = await db().jobPost.findMany({ select: { key: true, title: true, company: true } })
    const keys = new Set(known.map((p) => p.key))
    const jobs = new Set(known.map(sameJob))
    const fresh = items.filter((item) => {
      if (keys.has(item.key) || jobs.has(sameJob(item))) return false
      keys.add(item.key)
      jobs.add(sameJob(item))
      return true
    })
    if (fresh.length) await db().$transaction(fresh.map((data) => db().jobPost.create({ data })))
    return fresh.length
  },
  /**
   * Jobs read off a page or an email: new ones are added. A known one without a description takes the latest reading, so a
   * better read corrects a poor one; a full one only gains what was missing.
   */
  async merge(items: (Found & { keyword: string })[]) {
    const known = new Map((await db().jobPost.findMany({ where: { key: { in: items.map((i) => i.key) } } })).map((p) => [p.key, p]))
    let updated = 0
    for (const item of items) {
      const old = known.get(item.key)
      if (!old) continue
      const patch = Object.fromEntries(
        (['title', 'company', 'location', 'salary', 'postedAt'] as const)
          .filter((field) => item[field] && item[field] !== old[field] && (!old.jd || !old[field])).map((field) => [field, item[field]])
      )
      if (item.jd.length > old.jd.length) patch.jd = item.jd
      if (!Object.keys(patch).length) continue
      await db().jobPost.update({ where: { id: old.id }, data: patch })
      updated++
    }
    const added = await this.addFound(items.filter((item) => !known.has(item.key)))
    return { added, updated }
  },
  star: async (id: string, starred: boolean) => void (await db().jobPost.update({ where: { id }, data: { starred, seen: true } })),
  seen: async (id: string) => void (await db().jobPost.update({ where: { id }, data: { seen: true } })),
  async stage(id: string, stage: TrackedStage | 'hidden', now: Date) {
    const { appliedAt } = await db().jobPost.findUniqueOrThrow({ where: { id }, select: { appliedAt: true } })
    const applied = stage !== 'saved' && stage !== 'hidden'
    return toPost(await db().jobPost.update({ where: { id }, data: { stage, seen: true, appliedAt: appliedAt ?? (applied ? now : null) } }))
  },
  async manual(data: { key: string; url: string; title: string; company: string; jd: string }) {
    const post = { ...data, source: 'manual', stage: 'saved', seen: true }
    return toPost(await db().jobPost.upsert({ where: { key: data.key }, create: post, update: { stage: 'saved' } }))
  }
}

export const topics = {
  list: async () => (await db().jobTopic.findMany({ orderBy: { createdAt: 'asc' } })).map(toTopic),
  get: async (id: string) => toTopic(await db().jobTopic.findUniqueOrThrow({ where: { id } })),
  /** The same name (case-insensitive) is reused, so JDs do not spawn duplicate topics. */
  async ensure(name: string, group: Group) {
    const wanted = name.trim().toLocaleLowerCase('vi')
    const found = (await this.list()).find((t) => t.name.toLocaleLowerCase('vi') === wanted)
    return found ?? toTopic(await db().jobTopic.create({ data: { name: name.trim(), group } }))
  },
  delete: async (id: string) => void (await db().jobTopic.delete({ where: { id } }))
}

export type QuestionInput = {
  topicId: string; level: Level; question: string; answer: string
  kind?: Kind; say?: string; manual?: boolean; fromNote?: boolean
}

export const questions = {
  list: async () => (await db().jobQuestion.findMany({ orderBy: { createdAt: 'asc' } })).map(toQuestion),
  of: async (topicId: string) => (await db().jobQuestion.findMany({ where: { topicId }, orderBy: { createdAt: 'asc' } })).map(toQuestion),
  async add(items: QuestionInput[]) {
    return (await db().$transaction(items.map((data) => db().jobQuestion.create({ data })))).map(toQuestion)
  },
  star: async (id: string, starred: boolean) => void (await db().jobQuestion.update({ where: { id }, data: { starred } })),
  delete: async (id: string) => void (await db().jobQuestion.delete({ where: { id } }))
}

export const notes = {
  list: async () => (await db().jobNote.findMany({ orderBy: { createdAt: 'desc' } })).map(toNote),
  get: async (id: string) => toNote(await db().jobNote.findUniqueOrThrow({ where: { id } })),
  save: async (id: string | null, content: string, postId = '') =>
    toNote(id ? await db().jobNote.update({ where: { id }, data: { content } }) : await db().jobNote.create({ data: { content, postId } })),
  delete: async (id: string) => void (await db().jobNote.delete({ where: { id } }))
}
