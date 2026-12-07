import { randomUUID } from 'node:crypto'
import { systemPreferences } from 'electron'
import { z } from 'zod'
import { ClaudeProvider } from '../../../core/main/ai/claude'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { claudeBinary, claudeWorkdir } from '../../../core/main/env'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { DEFAULT_MODEL, type ClaudeModel } from '../../../core/shared/models'
import { aptis } from '../info'
import type { PaperSets, ReviewItem, Skill4 } from '../shared/api'
import { MAX_SECONDS, SAMPLE_RATE } from '../shared/audio'
import { LISTENING, READING, SPEAKING, WRITING_SETS } from '../shared/content'
import { dateKey, EMPTY, reduce, type Progress } from '../shared/progress'
import { chatInput, CHATTER, gradeInput, GRADER, paperRequest, parseChat, parseGrade, parsePaper, parseReview, PRACTICER, practiceInput, REVIEWER, reviewInput } from './ai'
import { startReminder } from './reminder'
import { actionSchema, progressSchema } from './schema'
import { createTranscriber } from './speech'

/** Chấm bài và soạn đề cần chính xác; trò chuyện cần nhanh. */
const CAREFUL: ClaudeModel = 'sonnet'
const MAX_PAPERS = 10

interface ReviewCache { date: string; items: ReviewItem[] }
const NO_REVIEW: ReviewCache = { date: '', items: [] }
const NO_PAPERS: PaperSets = { reading: [], listening: [], writing: [], speaking: [] }
const BUILT_IN = { reading: READING, listening: LISTENING, writing: WRITING_SETS, speaking: SPEAKING }

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const store = new SettingsStore<Progress>(aptis.id, progressSchema, EMPTY)
  const review = new SettingsStore<ReviewCache>(`${aptis.id}-review`, z.object({ date: z.string(), items: z.array(z.any()) }), NO_REVIEW)
  const sets = z.array(z.any())
  const papers = new SettingsStore<PaperSets>(`${aptis.id}-papers`, z.object({ reading: sets, listening: sets, writing: sets, speaking: sets }), NO_PAPERS)
  await Promise.all([store.load(), review.load(), papers.load()])
  const { handle } = tool.ipc

  // Ghi lần lượt: hai thao tác sát nhau không được đè mất của nhau.
  let queue: Promise<unknown> = Promise.resolve()
  const serial = <T>(work: () => Promise<T>) => {
    const result = queue.then(work)
    queue = result.catch(() => {})
    return result
  }

  const practised = new Map<string, Promise<ReviewItem[]>>()
  handle('progress:get', [], () => store.current)
  handle('progress:act', [actionSchema], (action) => serial(async () => {
    if (action.type === 'reset') {
      practised.clear()
      await Promise.all([review.update(NO_REVIEW), papers.update(NO_PAPERS)])
    }
    return store.update(reduce(store.current, action, dateKey()))
  }))

  const running = new Set<{ dispose(): void }>()
  let busy = 0
  const track = async <T>(work: () => Promise<T>) => {
    tool.assertNotUpdating()
    if (!busy++) tool.setActivity('processing')
    try {
      return await work()
    } finally {
      if (!--busy) tool.setActivity('idle')
    }
  }
  const provider = (model: ClaudeModel, systemPrompt: string, timeoutMs: number) =>
    new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model, systemPrompt, persist: false, timeoutMs }))
  /** Một lượt hỏi đáp riêng, xong thì đóng tiến trình. */
  const ask = (system: string, prompt: string, timeoutMs = 120_000) => track(async () => {
    const ai = provider(CAREFUL, system, timeoutMs)
    running.add(ai)
    try {
      return (await ai.send({ appSessionId: randomUUID(), claudeSessionId: null, prompt, onDelta: () => {} })).text
    } finally {
      running.delete(ai)
      ai.dispose()
    }
  })

  handle('ai:grade', [gradeInput], async (input) => parseGrade(await ask(GRADER, JSON.stringify(input))))

  let composing: Promise<ReviewItem[]> | null = null
  handle('ai:review', [reviewInput], ({ material, count, level }) => {
    const date = dateKey()
    if (review.current.date === date && review.current.items.length) return review.current.items
    return (composing ??= (async () => {
      const prompt = JSON.stringify({ date, count, level, items: material.map(({ en, vi }) => ({ en, vi })) })
      const questions = parseReview(await ask(REVIEWER, prompt, 240_000), material)
      await review.update({ date, items: questions })
      return questions
    })().finally(() => (composing = null)))
  })

  // Mỗi chương soạn một lần trong ngày; lỗi thì lần sau thử lại.
  handle('ai:practice', [practiceInput], ({ material, chapter, ...input }) => {
    const key = `${dateKey()}|${chapter}`
    let work = practised.get(key)
    if (!work) {
      const prompt = JSON.stringify({ ...input, items: material.map(({ en, vi }) => ({ en, vi })) })
      work = ask(PRACTICER, prompt, 240_000).then((text) => parseReview(text, material))
      practised.set(key, work)
      work.catch(() => practised.delete(key))
    }
    return work
  })

  // Giữ một tiến trình Claude cho cuộc trò chuyện đang diễn ra để Globe đáp nhanh.
  const chatter = provider(DEFAULT_MODEL, CHATTER, 60_000)
  let chatting = false
  handle('ai:chat', [chatInput], ({ conversation, ...input }) => track(async () => {
    if (chatting) throw new Error('Globe đang trả lời, đợi một chút')
    chatting = true
    try {
      const { text } = await chatter.send({ appSessionId: conversation, claudeSessionId: null, prompt: JSON.stringify({ ...input, turns: input.turns.slice(-8) }), onDelta: () => {} })
      return parseChat(text)
    } finally {
      chatting = false
    }
  }))

  handle('ai:papers', [], () => papers.current)
  handle('ai:paper', [z.enum(['reading', 'listening', 'writing', 'speaking'])], async (skill: Skill4) => {
    const titles = [...BUILT_IN[skill], ...papers.current[skill]].map((s) => s.title)
    const { system, prompt } = paperRequest(skill, titles)
    const set = parsePaper(skill, await ask(system, prompt, 240_000), `ai-${randomUUID().slice(0, 8)}`)
    return serial(() => papers.update({ [skill]: [...papers.current[skill], set].slice(-MAX_PAPERS) }))
  })

  const transcriber = createTranscriber()
  handle('speech:allow', [], () => process.platform !== 'darwin' || systemPreferences.askForMediaAccess('microphone'))
  handle('speech:transcribe', [z.instanceof(Float32Array).refine((s) => s.length <= SAMPLE_RATE * (MAX_SECONDS + 5), 'Đoạn ghi âm quá dài')],
    (samples) => track(() => transcriber.transcribe(samples)))

  return {
    dispose() {
      running.forEach((ai) => ai.dispose())
      chatter.dispose()
      transcriber.dispose()
    }
  }
}

export const aptisMain: MainTool = { info: aptis, activate, background: startReminder }
