import { dialog } from 'electron'
import { basename } from 'node:path'
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { claudeBinary, claudeWorkdir } from '../../../core/main/env'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { CLAUDE_MODELS } from '../../../core/shared/models'
import { interview } from '../info'
import { DEFAULT_SETTINGS, GROUPS, LEVELS, LIMITS, type Cv, type Group, type InterviewSettings, type Level } from '../shared/types'
import { claudeAsk } from './ai'
import { DOCUMENT_TYPES } from './documents'
import { cvPath, importCv, removeCv } from './files'
import { cvs, jobs, notes, questions, topics } from './repositories'
import { createService } from './service'
import { readPage } from './web'

const id = z.string().uuid()
const name = z.string().trim().min(1).max(80)
const group = z.enum(GROUPS.map((g) => g.id) as [Group, ...Group[]])
const level = z.enum(LEVELS.map((l) => l.id) as [Level, ...Level[]])
const jd = z.string().trim().min(1, 'Hãy dán JD hoặc link').max(LIMITS.text)
const newQuestion = z.object({ topicId: id, level, question: z.string().trim().min(1).max(LIMITS.question), answer: z.string().max(LIMITS.cvText) }).strict()
const note = z.string().trim().min(1).max(LIMITS.cvText)
const settingsSchema = z.object({
  model: z.enum(CLAUDE_MODELS.map((m) => m.id) as [string, ...string[]]),
  language: z.enum(['vi', 'en'])
})

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const settings = new SettingsStore<InterviewSettings>(interview.id, settingsSchema, DEFAULT_SETTINGS)
  await settings.load()
  const service = createService(
    claudeAsk(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), model: settings.current.model })),
    () => settings.current.language
  )

  // Tells the app shell it is busy, so Home shows a label and no update happens midway.
  let running = 0
  const busy = async <T>(work: () => Promise<T>) => {
    tool.assertNotUpdating()
    if (!running++) tool.setActivity('processing')
    try {
      return await work()
    } finally {
      if (!--running) tool.setActivity('idle')
    }
  }

  const { handle } = tool.ipc
  handle('cvs:list', [], () => cvs.list())
  handle('cvs:upload', [], async () => {
    const picked = await dialog.showOpenDialog(tool.window(), { properties: ['openFile', 'multiSelections'], filters: [{ name: 'CV', extensions: DOCUMENT_TYPES }] })
    const added: Cv[] = []
    const errors: string[] = []
    for (const file of picked.canceled ? [] : picked.filePaths) {
      try {
        added.push(await importCv(file))
      } catch (error) {
        errors.push(`${basename(file)}: ${(error as Error).message}`)
      }
    }
    return { added, errors }
  })
  handle('cvs:select', [id, z.boolean()], (cvId, selected) => cvs.select(cvId, selected))
  handle('cvs:preview', [id], async (cvId) => {
    const cv = await cvs.file(cvId)
    // macOS Quick Look: opens a viewer for PDF, DOCX, MD right in the app.
    tool.window().previewFile(cvPath(cv.file), cv.name)
  })
  handle('cvs:delete', [id], (cvId) => removeCv(cvId))

  handle('jobs:list', [], () => jobs.list())
  handle('jobs:analyze', [jd], (input) => busy(() => service.analyze(input, readPage)))
  handle('jobs:reanalyze', [id], (jobId) => busy(() => service.reanalyze(jobId)))
  handle('jobs:delete', [id], (jobId) => jobs.delete(jobId))

  handle('topics:list', [], () => topics.list())
  handle('topics:add', [name, group], (title, kind) => topics.ensure(title, kind))
  handle('topics:delete', [id], (topicId) => topics.delete(topicId))

  handle('questions:list', [], () => questions.list())
  handle('questions:generate', [id, level, id.nullable()], (topicId, wanted, jobId) => busy(() => service.generate(topicId, wanted, jobId)))
  handle('questions:add', [newQuestion], async (input) => busy(async () => service.add(input, (await jobs.list())[0]?.id ?? null)))
  handle('questions:star', [id, z.boolean()], (questionId, starred) => questions.star(questionId, starred))
  handle('questions:delete', [id], (questionId) => questions.delete(questionId))

  handle('notes:list', [], () => notes.list())
  handle('notes:save', [id.nullable(), note], (noteId, content) => notes.save(noteId, content))
  handle('notes:delete', [id], (noteId) => notes.delete(noteId))
  handle('notes:toQuestions', [id], (noteId) => busy(() => service.fromNote(noteId)))

  handle('settings:get', [], () => settings.current)
  handle('settings:update', [z.record(z.string(), z.unknown())], (patch) => settings.update(patch))

  return { dispose: () => {} }
}

export const interviewMain: MainTool = { info: interview, activate }
