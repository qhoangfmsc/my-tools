import { dialog } from 'electron'
import { basename } from 'node:path'
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { claudeBinary, claudeWorkdir } from '../../../core/main/env'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { CLAUDE_MODELS } from '../../../core/shared/models'
import { jobSearch } from '../info'
import { LOCATIONS, SITES, SOURCES, STAGES, type LocationId, type SiteId, type SourceId } from '../shared/posts'
import { DEFAULT_SETTINGS, GROUPS, LEVELS, LIMITS, type Cv, type Group, type JobSettings, type Level } from '../shared/types'
import { claudeAsk } from './ai'
import { jobBrief } from './brief'
import { createBrowser } from './browser'
import { DOCUMENT_TYPES } from './documents'
import { adoptCvFolder, cvPath, importCv, removeCv } from './files'
import { runSearch, searchSettings, startDailySearch } from './finder'
import { cancelConnect, connectMail, disconnectMail, mailState } from './mail'
import { cvs, notes, posts, questions, reports, topics } from './repositories'
import { createService } from './service'
import { readPage } from './web'

const id = z.string().uuid()
const name = z.string().trim().min(1).max(80)
const group = z.enum(GROUPS.map((g) => g.id) as [Group, ...Group[]])
const level = z.enum(LEVELS.map((l) => l.id) as [Level, ...Level[]])
const jd = z.string().trim().min(1, 'Hãy dán JD hoặc link').max(LIMITS.text)
const newQuestion = z.object({ topicId: id, level, question: z.string().trim().min(1).max(LIMITS.question), answer: z.string().max(LIMITS.cvText) }).strict()
const note = z.string().trim().min(1).max(LIMITS.cvText)
const stage = z.enum([...STAGES.map((s) => s.id), 'hidden' as const])
const site = z.enum(SITES.map((s) => s.id) as [SiteId, ...SiteId[]])
const keyword = z.string().trim().min(1).max(LIMITS.keyword)
const googleClient = z.object({
  id: z.string().trim().max(200).regex(/\.apps\.googleusercontent\.com$/, 'Client ID chưa đúng, hãy copy dòng kết thúc bằng .apps.googleusercontent.com'),
  secret: z.string().trim().min(8, 'Thiếu Client secret, hãy copy từ Google Cloud').max(200)
}).strict()
const searchPatch = z.object({
  keywords: z.array(z.string().trim().min(1).max(LIMITS.keyword)).max(LIMITS.keywords),
  skills: z.array(z.string().trim().min(1).max(LIMITS.keyword)).max(LIMITS.skills),
  places: z.array(z.enum(LOCATIONS.map((l) => l.id) as [LocationId, ...LocationId[]])),
  minSalary: z.number().min(0).max(1000),
  excluded: z.array(z.string().trim().min(1).max(LIMITS.keyword)).max(LIMITS.excluded),
  sources: z.array(z.enum(SOURCES.map((s) => s.id) as [SourceId, ...SourceId[]])),
  daily: z.boolean()
}).partial().strict()
const settingsSchema = z.object({
  model: z.enum(CLAUDE_MODELS.map((m) => m.id) as [string, ...string[]]),
  language: z.enum(['vi', 'en'])
})

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const settings = new SettingsStore<JobSettings>(jobSearch.id, settingsSchema, DEFAULT_SETTINGS)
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

  const browser = createBrowser({ parent: tool.window, save: (items) => posts.merge(items), emit: (event) => tool.emit(event) })

  const { handle } = tool.ipc
  handle('browser:signed-in', [site], (siteId) => browser.signedIn(siteId))
  handle('browser:open', [site, keyword, z.boolean()], async (siteId, wanted, signIn) =>
    browser.open(siteId, wanted, (await searchSettings.load()).places.find((p) => p !== 'remote'), signIn))
  handle('browser:open-post', [id], async (postId) => {
    const post = await posts.get(postId)
    browser.openUrl(post.url, post.keyword)
  })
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

  handle('search:get', [], () => searchSettings.load())
  handle('search:update', [searchPatch], async (patch) => (await searchSettings.load(), searchSettings.update(patch)))
  handle('search:run', [], () => busy(() => runSearch()))

  handle('mail:get', [], () => mailState())
  handle('mail:connect', [googleClient.nullable()], (client) => busy(() => connectMail(client)))
  handle('mail:cancel', [], () => cancelConnect())
  handle('mail:disconnect', [], () => disconnectMail())

  handle('posts:list', [], () => posts.list())
  handle('posts:seen', [id], (postId) => posts.seen(postId))
  handle('posts:star', [id, z.boolean()], (postId, starred) => posts.star(postId, starred))
  handle('posts:stage', [id, stage], (postId, next) => posts.stage(postId, next, new Date()))
  handle('posts:analyze', [id], (postId) => busy(() => service.analyzePost(postId)))
  handle('posts:track', [id], (reportId) => service.track(reportId))

  handle('reports:list', [], () => reports.list())
  handle('reports:analyze', [jd], (input) => busy(() => service.analyze(input, readPage)))
  handle('reports:reanalyze', [id], (reportId) => busy(() => service.reanalyze(reportId)))
  handle('reports:delete', [id], (reportId) => reports.delete(reportId))

  handle('topics:list', [], () => topics.list())
  handle('topics:add', [name, group], (title, kind) => topics.ensure(title, kind))
  handle('topics:delete', [id], (topicId) => topics.delete(topicId))

  handle('questions:list', [], () => questions.list())
  handle('questions:generate', [id, level, id.nullable()], (topicId, wanted, reportId) => busy(() => service.generate(topicId, wanted, reportId)))
  handle('questions:add', [newQuestion], async (input) => busy(async () => service.add(input, (await reports.list())[0]?.id ?? null)))
  handle('questions:star', [id, z.boolean()], (questionId, starred) => questions.star(questionId, starred))
  handle('questions:delete', [id], (questionId) => questions.delete(questionId))

  handle('notes:list', [], () => notes.list())
  handle('notes:save', [id.nullable(), note, z.union([id, z.literal('')])], (noteId, content, postId) => notes.save(noteId, content, postId))
  handle('notes:delete', [id], (noteId) => notes.delete(noteId))
  handle('notes:toQuestions', [id], (noteId) => busy(() => service.fromNote(noteId)))

  handle('settings:get', [], () => settings.current)
  handle('settings:update', [z.record(z.string(), z.unknown())], (patch) => settings.update(patch))

  return {
    dispose: () => {
      cancelConnect()
      browser.dispose()
    }
  }
}

export const jobSearchMain: MainTool = {
  info: jobSearch,
  activate,
  brief: jobBrief,
  background(context) {
    adoptCvFolder()
    return startDailySearch(context)
  }
}
