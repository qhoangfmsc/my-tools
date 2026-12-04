import { z } from 'zod'
import type { NewQuestion } from '../shared/api'
import { BATCH, GROUPS, LEVELS, LIMITS, type Group, type Language, type Level } from '../shared/types'
import type { Ask } from './ai'
import { cvs, jobs, notes, questions, topics, type CvText } from './repositories'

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
const PERSONA = 'Bạn là HR kiêm người phỏng vấn khó tính ở một công ty công nghệ lớn: thực tế, thẳng thắn, không khen xã giao, không bịa.'
const inLanguage = (language: Language) => (language === 'en' ? 'tiếng Anh' : 'tiếng Việt (giữ thuật ngữ kỹ thuật tiếng Anh)')
const ANSWER_STYLE = `"answer" là đáp án để HỌC THUỘC: câu đầu trả lời thẳng, sau đó vài gạch đầu dòng "- " nêu ý chính, thêm ví dụ hoặc đoạn code ngắn khi cần. Chính xác, cô đọng.
"say" là cách nói khi trả lời thật: 1–3 câu khéo léo, tự nhiên, trung thực; không xúi bịa kinh nghiệm không có trong CV. "kind": theory (lý thuyết) hoặc situation (tình huống xử lý).`

export function createService(ask: Ask, language: () => Language) {
  /** Ghi chép mới nhất trước, cắt bớt cho vừa một lượt hỏi. */
  const experiences = async () => {
    let left = NOTE_BUDGET
    const out: string[] = []
    for (const note of await notes.list()) {
      if (left <= 0) break
      const item = note.content.slice(0, left)
      left -= item.length
      out.push(item)
    }
    return out
  }

  /** Lọc lấy riêng JD từ chữ của cả trang web (menu, quảng cáo, tin liên quan...). */
  const cleanPage = async (page: string) => {
    const result = await ask(`"page" là chữ lấy từ một trang web tuyển dụng. Trích NGUYÊN VĂN phần mô tả công việc (tên vị trí, công ty, trách nhiệm, yêu cầu, quyền lợi, địa điểm, lương nếu có), bỏ menu, quảng cáo, tin khác. Không tóm tắt, không dịch.
Nếu trang không chứa JD (đòi đăng nhập, báo lỗi, chặn robot...) thì found=false.
Mẫu: {"found":true,"jd":""}`, { page }, cleanSchema)
    if (!result.found || !result.jd.trim()) throw new Error('Link này không đọc được JD (có thể trang đòi đăng nhập). Hãy copy nội dung JD rồi dán vào.')
    return result.jd
  }

  const analyzeJd = async (id: string | null, jdText: string, sourceUrl: string, used: CvText[]) => {
    const existing = (await topics.list()).map((t) => t.name)
    const { title, ...analysis } = await ask(`${PERSONA}
Phân tích JD và các CV ứng viên đưa ra. Viết bằng tiếng Việt, ngắn gọn dễ đọc, từ khóa giữ nguyên. Chỉ dựa trên bằng chứng trong CV.
- "title": "Vị trí – Công ty".
- "focus": 3–7 điều ứng viên cần LƯU Ý và TRỌNG TÂM phải chuẩn bị, quan trọng nhất trước. "experiences" là ghi chép, feedback từ các lần phỏng vấn trước: lỗi từng mắc mà liên quan JD này phải đứng đầu và nói rõ là rút từ ghi chép.
- "jdSummary": 4–7 gạch đầu dòng tóm tắt JD.
- "hr": đánh giá như đang lọc hồ sơ thật: điểm 0–100, "verdict" (ví dụ "Cho qua vòng CV", "Còn lưỡng lự", "Loại"), lý do, và "redFlags" là những điểm sẽ bị soi.
- "cvs": chấm RIÊNG từng CV (đúng "name" đã cho), "bestCv" là tên CV nên gửi. Không có CV thì "cvs": [] và hr.score = 0.
- "requirements": đi theo từng yêu cầu của JD, đối chiếu với CV tốt nhất.
- "talk": 4–8 tình huống khó có thể bị hỏi (điểm yếu, thiếu kinh nghiệm, lý do nghỉ, lương...) và cách nói khéo léo, thực tế, TRUNG THỰC.
- "topics": 8–16 chủ đề cần ôn: từng công nghệ trong tech stack (group "tech"); nền tảng như Database, Backend, Frontend, API, mạng, bảo mật, OOP, thiết kế hệ thống (group "basic"); dự án trong CV ("project"); hành vi và HR ("soft"). Tên ngắn; cùng chủ đề thì dùng đúng tên trong "existingTopics".
Mẫu: {"title":"","focus":[{"title":"","detail":""}],"jdSummary":[""],"hr":{"score":0,"verdict":"","comment":"","redFlags":[""]},"cvs":[{"name":"","score":0,"strengths":[""],"weaknesses":[""],"fixes":["nên sửa gì"]}],"bestCv":"","requirements":[{"title":"","score":0,"matched":[""],"gaps":[""],"advice":[""]}],"talk":[{"situation":"","say":""}],"topics":[{"name":"","group":"tech|basic|project|soft"}]}`,
      { jd: jdText, cvs: used, experiences: await experiences(), existingTopics: existing }, analysisSchema)
    // Tên chủ đề trong phân tích phải trùng với kho, để bấm vào là mở đúng chủ đề.
    const saved = new Map<string, { name: string; group: Group }>()
    for (const t of analysis.topics) {
      const { name, group } = await topics.ensure(t.name, t.group)
      saved.set(name, { name, group })
    }
    return jobs.save(id, { title, jdText, sourceUrl, cvs: used, analysis: { ...analysis, topics: [...saved.values()] } })
  }

  /** CV và JD của hồ sơ đang xem, làm ngữ cảnh khi soạn câu hỏi. */
  const context = async (jobId: string | null) => {
    const job = jobId ? await jobs.source(jobId) : null
    return { jd: job?.jdText ?? '', cvs: job?.cvs ?? [] }
  }

  return {
    async analyze(input: string, readPage: (url: string) => Promise<string>) {
      const value = input.trim()
      const url = /^https?:\/\/\S+$/i.test(value) ? value : ''
      const jdText = url ? await cleanPage((await readPage(url)).slice(0, LIMITS.text)) : value
      return analyzeJd(null, jdText, url, await cvs.selected())
    },

    async reanalyze(jobId: string) {
      const job = await jobs.source(jobId)
      const selected = await cvs.selected()
      return analyzeJd(jobId, job.jdText, job.sourceUrl, selected.length ? selected : job.cvs)
    },

    async generate(topicId: string, wanted: Level, jobId: string | null) {
      const topic = await topics.get(topicId)
      const asked = (await questions.of(topicId)).map((q) => ({ level: q.level, question: q.question }))
      const result = await ask(`${PERSONA}
Soạn ${BATCH} câu hỏi phỏng vấn MỚI kèm đáp án cho chủ đề trong "topic", đúng level ${wanted}, gồm cả lý thuyết nền tảng lẫn tình huống xử lý thực tế, xếp từ dễ đến khó.
junior: từ khái niệm cơ bản nhất, cách dùng, lỗi hay gặp. middle: cơ chế bên trong, so sánh, debug, xử lý tình huống. senior: thiết kế, đánh đổi, hiệu năng, sự cố, dẫn dắt.
Không trùng ý với "asked". Ưu tiên điều sát JD, CV và đặc biệt những điểm yếu, câu từng bị hỏi trong "experiences".
Câu hỏi, đáp án và cách nói viết bằng ${inLanguage(language())}. ${ANSWER_STYLE}
Mẫu: {"questions":[{"question":"","answer":"","say":"","kind":"theory|situation"}]}`,
        { topic: topic.name, ...(await context(jobId)), experiences: await experiences(), asked: asked.slice(-200) }, batchSchema)
      return questions.add(result.questions.map((q) => ({ ...q, topicId, level: wanted })))
    },

    async add(input: NewQuestion, jobId: string | null) {
      const base = { ...input, manual: true }
      if (input.answer.trim()) return (await questions.add([base]))[0]!
      const topic = await topics.get(input.topicId)
      const written = await ask(`${PERSONA}
Viết đáp án cho câu hỏi phỏng vấn trong "question" (chủ đề "topic", level ${input.level}).
Viết bằng ${inLanguage(language())}. ${ANSWER_STYLE}
Mẫu: {"answer":"","say":"","kind":"theory|situation"}`,
        { topic: topic.name, question: input.question, ...(await context(jobId)), experiences: await experiences() }, oneSchema)
      return (await questions.add([{ ...base, ...written }]))[0]!
    },

    async fromNote(noteId: string) {
      const note = await notes.get(noteId)
      const known = await topics.list()
      const existing = await questions.list()
      const result = await ask(`${PERSONA}
"note" là ghi chép, feedback của ứng viên sau phỏng vấn. Soạn câu hỏi ôn kèm đáp án: ĐẦU TIÊN là mọi câu hoặc điểm yếu được nhắc trong ghi chép, sau đó tối đa 6 câu hỏi nối tiếp đào sâu ĐÚNG những vấn đề đó. Không lan sang chủ đề ghi chép không đề cập. Không trùng "asked".
Xếp mỗi câu vào một chủ đề (dùng lại đúng tên trong "topics" nếu hợp) và một level junior|middle|senior.
Viết bằng ${inLanguage(language())}. ${ANSWER_STYLE}
Mẫu: {"questions":[{"topic":"","group":"tech|basic|project|soft","level":"","question":"","answer":"","say":"","kind":"theory|situation"}]}`,
        { note: note.content, topics: known.map((t) => t.name), asked: existing.slice(-200).map((q) => q.question) }, fromNoteSchema)
      const items = []
      for (const { topic, group, ...q } of result.questions) items.push({ ...q, topicId: (await topics.ensure(topic, group)).id, fromNote: true })
      const added = await questions.add(items)
      return { topics: await topics.list(), questions: added }
    }
  }
}
