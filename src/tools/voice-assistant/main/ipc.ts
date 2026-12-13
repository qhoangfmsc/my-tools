import { dialog, shell } from 'electron'
import { inspectMedia } from '../../../core/main/security/file-guard'
import { z } from 'zod'
import type { AIProvider } from '../../../core/main/ai/claude'
import type { SettingsStore } from '../../../core/main/database/settings-store'
import { findBinary } from '../../../core/main/env'
import type { ToolContext } from '../../../core/main/tools/types'
import { LOOKUP_MAX } from '../shared/lookup'
import { CLAUDE_MODELS } from '../../../core/shared/models'
import type { Settings, VoiceEvent } from '../shared/types'
import { runDiagnostics } from './diagnostics'
import { segments, sessions } from './repositories'
import type { ChatService } from './sessions/chat'
import type { LookupService } from './sessions/lookup'
import type { Recorder } from './sessions/recorder'
import type { Translator } from './sessions/translator'

export interface Context {
  tool: ToolContext
  settings: SettingsStore<Settings>
  recorder: Recorder
  chat: ChatService
  translator: Translator
  lookup: LookupService
  ai: AIProvider
  emit: (event: VoiceEvent) => void
  applySettings: () => void
}

const id = z.string().uuid()
const title = z.string().trim().min(1).max(120)
const text = z.string().trim().min(1).max(20000)
const source = z.enum(['Microphone', 'System'])

const sessionPatch = z.object({
  model: z.enum(CLAUDE_MODELS.map((m) => m.id) as [string, ...string[]]).optional(),
  context: z.string().max(4000).optional()
}).strict()

export function registerIpc(c: Context): void {
  const { handle, on } = c.tool.ipc
  const window = c.tool.window

  handle('sessions:list', [], () => sessions.list())
  handle('sessions:create', [title.optional()], (name) =>
    sessions.create(name ?? `Trò chuyện ${new Date().toLocaleString('vi-VN')}`))
  handle('sessions:open', [id], async (sessionId) => {
    const detail = await sessions.open(sessionId)
    c.ai.warm(sessionId, detail.session.claudeSessionId, detail.session.model)
    c.translator.add(detail.segments.slice(-30))
    return detail
  })
  handle('sessions:rename', [id, title], (sessionId, name) => sessions.rename(sessionId, name))
  handle('sessions:configure', [id, sessionPatch], async (sessionId, patch) => {
    await sessions.configure(sessionId, patch)
    if (patch.model) {
      const session = await sessions.get(sessionId)
      c.ai.warm(sessionId, session.claudeSessionId, session.model)
    }
  })
  handle('sessions:delete', [id], async (sessionId) => {
    if (c.recorder.sessionId === sessionId) throw new Error('Hãy dừng ghi âm trước khi xóa session này')
    await c.chat.cancel(sessionId)
    c.ai.dispose()
    await sessions.delete(sessionId)
  })

  handle('lookup:warm', [], () => c.lookup.warm())
  handle('lookup:ask', [z.string().trim().min(1).max(LOOKUP_MAX.term), z.string().max(LOOKUP_MAX.sentence)],
    (term, sentence) => c.lookup.ask(term, sentence))
  handle('lookup:system', [], () => window().webContents.showDefinitionForSelection())
  handle('lookup:openDictionary', [], async () => {
    const failed = await shell.openPath('/System/Applications/Dictionary.app')
    if (failed) throw new Error(`Không mở được app Từ điển: ${failed}`)
  })

  handle('audio:start', [id], (sessionId) => (c.tool.assertNotUpdating(), c.recorder.start(sessionId)))
  handle('audio:stop', [], () => c.recorder.stop())
  handle('audio:import', [id], async (sessionId) => {
    c.tool.assertNotUpdating()
    const ffmpeg = findBinary('ffmpeg')
    if (!ffmpeg) throw new Error('Chưa có FFmpeg. Chạy: brew install ffmpeg')
    const picked = await dialog.showOpenDialog(window(), {
      properties: ['openFile'],
      filters: [{ name: 'Audio / Video', extensions: ['mp3', 'm4a', 'wav', 'aac', 'flac', 'ogg', 'opus', 'mp4', 'mov', 'mkv', 'webm', 'avi'] }]
    })
    if (picked.canceled || !picked.filePaths[0]) return false
    await inspectMedia(picked.filePaths[0], ['audio', 'video'])
    // Runs in the background; progress and errors go through events.
    c.recorder.importFile(sessionId, ffmpeg, picked.filePaths[0]).catch((e) => c.emit({ type: 'error', message: (e as Error).message }))
    return true
  })
  handle('audio:cancelImport', [], () => c.recorder.cancelImport())
  handle('audio:updateSegment', [id, text], async (segmentId, content) => {
    const segment = await segments.update(segmentId, content)
    c.translator.add([segment])
    return segment
  })
  handle('audio:retranslate', [id], async (segmentId) => c.translator.add([await segments.get(segmentId)]))
  handle('audio:deleteSegment', [id], (segmentId) => segments.delete(segmentId))
  on('audio:push', (rawSource, samples) => {
    const parsed = source.safeParse(rawSource)
    if (!parsed.success || !(samples instanceof Float32Array) || samples.length > 32000) return
    c.recorder.push(parsed.data, samples)
  })

  handle('chat:sendTranscript', [id], (sessionId) => c.recorder.sendNow(sessionId))
  handle('chat:sendText', [id, text], (sessionId, content) => c.chat.sendText(sessionId, content))
  handle('chat:retry', [id], (messageId) => c.chat.retry(messageId))
  handle('chat:cancel', [], () => c.chat.cancel())

  handle('settings:get', [], () => c.settings.current)
  handle('settings:update', [z.record(z.string(), z.unknown())], async (patch) => {
    const next = await c.settings.update(patch)
    c.applySettings()
    return next
  })
  handle('diagnostics:run', [], () => runDiagnostics())
}
