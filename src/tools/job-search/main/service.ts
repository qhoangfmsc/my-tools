import { z } from 'zod'
import type { NewQuestion } from '../shared/api'
import { BATCH, GROUPS, LEVELS, LIMITS, type Group, type Language, type Level } from '../shared/types'
import type { Ask } from './ai'
import { cvs, notes, posts, questions, reports, topics, type CvText } from './repositories'

const text = z.string().catch('')
const list = z.array(z.string()).catch([])
const score = z.coerce.number().catch(0).transform((n) => Math.max(0, Math.min(100, Math.round(n))))
const group = z.enum(GROUPS.map((g) => g.id) as [Group, ...Group[]]).catch('tech')
const level = z.enum(LEVELS.map((l) => l.id) as [Level, ...Level[]]).catch('middle')
const kind = z.enum(['theory', 'situation']).catch('theory')

const cleanSchema = z.object({ found: z.boolean(), jd: text })
const analysisSchema = z.object({
  title: z.string().min(1),
  focus: z.array(z.object({ title: z.string(), detail: text })).min(1),
  jdSummary: z.array(z.string()).min(1),
  hr: z.object({ score, verdict: text, comment: text, redFlags: list }),
  cvs: z.array(z.object({ name: z.string(), score, strengths: list, weaknesses: list, fixes: list })).catch([]),
  bestCv: text,
  requirements: z.array(z.object({ title: z.string(), score, matched: list, gaps: list, advice: list })).min(1),
  talk: z.array(z.object({ situation: z.string(), say: z.string() })).catch([]),
  topics: z.array(z.object({ name: z.string().trim().min(1).max(80), group })).min(1)
})
const answered = { question: z.string().trim().min(1), answer: z.string().trim().min(1), say: text, kind }
const batchSchema = z.object({ questions: z.array(z.object(answered)).min(1) })
const oneSchema = z.object({ answer: z.string().trim().min(1), say: text, kind })
const fromNoteSchema = z.object({
  questions: z.array(z.object({ topic: z.string().trim().min(1).max(80), group, level, ...answered })).min(1)
})

const NOTE_BUDGET = 12000
const PERSONA = 'You are an HR person and a demanding interviewer at a large tech company: realistic, blunt, no polite flattery, no making things up.'
const inLanguage = (language: Language) => (language === 'en' ? 'English' : 'Vietnamese (keeping technical terms in English)')
const ANSWER_STYLE = `"answer" is the answer to MEMORISE: the first sentence answers directly, then a few "- " bullet points give the key ideas, adding an example or a short code snippet when needed. Accurate and concise.
"say" is how to say it when really answering: 1–3 tactful, natural, truthful sentences; never encourage inventing experience that is not in the CV. "kind": theory (theory) or situation (handling a situation).`

export function createService(ask: Ask, language: () => Language) {
  /** Newest notes first, trimmed to fit one question round. */
  const experiences = async () => {
    let left = NOTE_BUDGET
    const out: string[] = []
    const about = new Map((await posts.list()).map((p) => [p.id, `[${p.title} – ${p.company}, ${p.stage}] `]))
    for (const note of await notes.list()) {
      if (left <= 0) break
      const item = ((about.get(note.postId) ?? '') + note.content).slice(0, left)
      left -= item.length
      out.push(item)
    }
    return out
  }

  /** Extracts just the JD from the text of a whole web page (menus, ads, related news...). */
  const cleanPage = async (page: string) => {
    const result = await ask(`"page" is text taken from a job-posting web page. Extract VERBATIM the job description (position name, company, responsibilities, requirements, benefits, location, salary if any), dropping menus, ads and other posts. Do not summarise, do not translate.
If the page does not contain a JD (asks to log in, shows an error, blocks robots...) then found=false.
Sample: {"found":true,"jd":""}`, { page }, cleanSchema)
    if (!result.found || !result.jd.trim()) throw new Error('Link này không đọc được JD (có thể trang đòi đăng nhập). Hãy copy nội dung JD rồi dán vào.')
    return result.jd
  }

  const analyzeJd = async (id: string | null, jdText: string, sourceUrl: string, used: CvText[], postId = '') => {
    const existing = (await topics.list()).map((t) => t.name)
    const { title, ...analysis } = await ask(`${PERSONA}
Analyse the JD and the CVs the candidate provides. Write in Vietnamese, concise and easy to read, keeping keywords as they are. Rely only on evidence in the CV.
- "title": "Position – Company".
- "focus": 3–7 things the candidate must WATCH OUT for and the FOCUS to prepare, most important first. "experiences" are notes and feedback from previous interviews: mistakes made before that relate to this JD must come first and say clearly that they come from the notes.
- "jdSummary": 4–7 bullet points summarising the JD.
- "hr": assess as if screening a real application: score 0–100, "verdict" (for example "Pass the CV round", "Undecided", "Rejected", written in Vietnamese), the reasons, and "redFlags" being the points that will be scrutinised.
- "cvs": grade EACH CV SEPARATELY (exactly the given "name"), "bestCv" is the name of the CV to send. With no CV then "cvs": [] and hr.score = 0.
- "requirements": follow each requirement of the JD, matching it against the best CV.
- "talk": 4–8 tough situations that may be asked (weaknesses, missing experience, reason for leaving, salary...) and a tactful, realistic, HONEST way to say it.
- "topics": 8–16 topics to review: each technology in the tech stack (group "tech"); foundations such as Database, Backend, Frontend, API, networking, security, OOP, system design (group "basic"); projects in the CV ("project"); behaviour and HR ("soft"). Short names; for the same topic use exactly the name in "existingTopics".
Sample: {"title":"","focus":[{"title":"","detail":""}],"jdSummary":[""],"hr":{"score":0,"verdict":"","comment":"","redFlags":[""]},"cvs":[{"name":"","score":0,"strengths":[""],"weaknesses":[""],"fixes":["what to fix"]}],"bestCv":"","requirements":[{"title":"","score":0,"matched":[""],"gaps":[""],"advice":[""]}],"talk":[{"situation":"","say":""}],"topics":[{"name":"","group":"tech|basic|project|soft"}]}`,
      { jd: jdText, cvs: used, experiences: await experiences(), existingTopics: existing }, analysisSchema)
    // Topic names in the analysis must match the store, so clicking opens exactly that topic.
    const saved = new Map<string, { name: string; group: Group }>()
    for (const t of analysis.topics) {
      const { name, group } = await topics.ensure(t.name, t.group)
      saved.set(name, { name, group })
    }
    return reports.save(id, { title, jdText, sourceUrl, postId, cvs: used, analysis: { ...analysis, topics: [...saved.values()] } })
  }

  /** The CV and JD of the profile being viewed, used as context when writing questions. */
  const context = async (reportId: string | null) => {
    const job = reportId ? await reports.source(reportId) : null
    return { jd: job?.jdText ?? '', cvs: job?.cvs ?? [] }
  }

  return {
    async analyze(input: string, readPage: (url: string) => Promise<string>) {
      const value = input.trim()
      const url = /^https?:\/\/\S+$/i.test(value) ? value : ''
      const jdText = url ? await cleanPage((await readPage(url)).slice(0, LIMITS.text)) : value
      return analyzeJd(null, jdText, url, await cvs.selected())
    },

    async reanalyze(reportId: string) {
      const job = await reports.source(reportId)
      const selected = await cvs.selected()
      return analyzeJd(reportId, job.jdText, job.sourceUrl, selected.length ? selected : job.cvs, job.postId)
    },

    async analyzePost(postId: string) {
      const post = await posts.get(postId)
      if (!post.jd) throw new Error('Job này chưa có JD, hãy bấm "Lấy JD" rồi so lại')
      const jd = [post.title, post.company, post.location, post.salary, '', post.jd].join('\n').slice(0, LIMITS.text)
      return analyzeJd(null, jd, post.url, await cvs.selected(), postId)
    },

    /** A job analysed from pasted text becomes a post, so its application can be tracked. */
    async track(reportId: string) {
      const report = await reports.source(reportId)
      const [title = report.title, company = ''] = report.title.split(' – ')
      const post = await posts.manual({ key: `manual:${reportId}`, url: report.sourceUrl, title, company, jd: report.jdText })
      return { post, report: await reports.link(reportId, post.id) }
    },

    async generate(topicId: string, wanted: Level, reportId: string | null) {
      const topic = await topics.get(topicId)
      const asked = (await questions.of(topicId)).map((q) => ({ level: q.level, question: q.question }))
      const result = await ask(`${PERSONA}
Write ${BATCH} NEW interview questions with answers for the topic in "topic", at exactly level ${wanted}, covering both foundational theory and real situations, ordered from easy to hard.
junior: from the most basic concepts, usage, common mistakes. middle: internals, comparisons, debugging, handling situations. senior: design, trade-offs, performance, incidents, leading.
Do not repeat ideas from "asked". Prefer what is close to the JD, the CV and especially the weaknesses and questions once asked in "experiences".
Write the questions, answers and wording in ${inLanguage(language())}. ${ANSWER_STYLE}
Sample: {"questions":[{"question":"","answer":"","say":"","kind":"theory|situation"}]}`,
        { topic: topic.name, ...(await context(reportId)), experiences: await experiences(), asked: asked.slice(-200) }, batchSchema)
      return questions.add(result.questions.map((q) => ({ ...q, topicId, level: wanted })))
    },

    async add(input: NewQuestion, reportId: string | null) {
      const base = { ...input, manual: true }
      if (input.answer.trim()) return (await questions.add([base]))[0]!
      const topic = await topics.get(input.topicId)
      const written = await ask(`${PERSONA}
Write the answer to the interview question in "question" (topic "topic", level ${input.level}).
Write in ${inLanguage(language())}. ${ANSWER_STYLE}
Sample: {"answer":"","say":"","kind":"theory|situation"}`,
        { topic: topic.name, question: input.question, ...(await context(reportId)), experiences: await experiences() }, oneSchema)
      return (await questions.add([{ ...base, ...written }]))[0]!
    },

    async fromNote(noteId: string) {
      const note = await notes.get(noteId)
      const known = await topics.list()
      const existing = await questions.list()
      const result = await ask(`${PERSONA}
"note" is the candidate's notes and feedback after an interview. Write review questions with answers: FIRST every question or weakness mentioned in the notes, then at most 6 follow-up questions digging into EXACTLY those problems. Do not stray into topics the notes do not mention. Do not repeat "asked".
Put each question under a topic (reuse the exact name in "topics" if it fits) and a level junior|middle|senior.
Write in ${inLanguage(language())}. ${ANSWER_STYLE}
Sample: {"questions":[{"topic":"","group":"tech|basic|project|soft","level":"","question":"","answer":"","say":"","kind":"theory|situation"}]}`,
        { note: note.content, topics: known.map((t) => t.name), asked: existing.slice(-200).map((q) => q.question) }, fromNoteSchema)
      const items = []
      for (const { topic, group, ...q } of result.questions) items.push({ ...q, topicId: (await topics.ensure(topic, group)).id, fromNote: true })
      const added = await questions.add(items)
      return { topics: await topics.list(), questions: added }
    }
  }
}
