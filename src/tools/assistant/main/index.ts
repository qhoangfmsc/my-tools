import { app, dialog, net, powerMonitor, shell } from 'electron'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { claudeUsage } from '../../../core/main/ai/claude-usage'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { claudeBinary, projectDir } from '../../../core/main/env'
import type { BackgroundContext, MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { CLAUDE_MISSING } from '../../../core/shared/claude-recovery'
import { usedUp } from '../../../core/shared/claude-usage'
import { CLAUDE_MODELS, type ClaudeModel } from '../../../core/shared/models'
import { assistant } from '../info'
import { codePrompt, enabledTools, FOCUS, parseMcp, systemPrompt } from '../shared/rules'
import { DEFAULT_SETTINGS, type AssistantEvent, type Chat, type Command, type Settings } from '../shared/types'
import type { AgentConfig } from './agent'
import { ChatService } from './chat'
import { desktopApp, openDesktop, startRemote, stopRemote } from './desktop'
import { PICTURE_FILE, PictureStore } from './pictures'
import { chats, messages } from './repository'
import { Retries, retryStore } from './retry'
import { isTrusted, trustFolder } from './trust'

const model = z.enum(CLAUDE_MODELS.map((m) => m.id) as [ClaudeModel, ...ClaudeModel[]])
const id = z.string().uuid()
const focus = z.string().max(40).regex(FOCUS)
const toolName = z.string().regex(/^[\w-]{1,120}$/)

const schema = z.object({
  model,
  tools: z.object({ web: z.boolean(), read: z.boolean(), write: z.boolean() }),
  autoAllow: z.array(toolName).max(100),
  workdir: z.string().max(1000),
  instructions: z.string().max(10_000),
  mcp: z.string().max(50_000),
  fullAccess: z.boolean()
})

const draft = z.object({
  text: z.string().max(100_000),
  pictures: z.array(z.object({
    mediaType: z.enum(['image/jpeg', 'image/png']),
    data: z.string().max(15_000_000),
    thumb: z.string().max(200_000),
    view: z.string().max(15_000_000).optional()
  })).max(10),
  files: z.array(z.string().min(1).max(1000)).max(20)
})

/** The app's own working folder and MCP file live in the data folder under the tool's name, so Settings counts them for this tool. */
const defaultFolder = () => join(app.getPath('userData'), 'assistant-files')
const mcpFile = () => join(app.getPath('userData'), 'assistant-mcp.json')
const pictureFolder = () => join(app.getPath('userData'), 'assistant-pictures')

/** Writes the MCP servers for the CLI; null when there are none (or the text is broken, which the settings screen already shows). */
function writeMcp(text: string): string | null {
  const parsed = parseMcp(text)
  if ('error' in parsed || !Object.keys(parsed.servers).length) {
    rmSync(mcpFile(), { force: true })
    return null
  }
  writeFileSync(mcpFile(), JSON.stringify({ mcpServers: parsed.servers }, null, 2))
  return mcpFile()
}

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const store = new SettingsStore<Settings>(assistant.id, schema, DEFAULT_SETTINGS)
  await store.load()
  await messages.closeUnfinished()
  let mcp = writeMcp(store.current.mcp)

  const workdir = () => {
    const dir = store.current.workdir || defaultFolder()
    mkdirSync(dir, { recursive: true })
    return dir
  }
  const emit = (event: AssistantEvent) => tool.emit(event)
  const binary = () => {
    const found = claudeBinary()
    if (!found) throw new Error(CLAUDE_MISSING)
    return found
  }
  const agentConfig = (chosen: string, dirs: string[], focus: string): AgentConfig => {
    const { instructions } = store.current
    if (focus) {
      const project = projectDir()
      if (!project) throw new Error('Không tìm thấy thư mục mã nguồn Our World trên máy này')
      if (focus !== 'app' && !existsSync(join(project, 'src/tools', focus))) throw new Error(`Không có mini app "${focus}" trong mã nguồn`)
      return {
        binary: binary(), cwd: project, model: chosen, dirs: dirs.filter((d) => d !== project), code: true, full: store.current.fullAccess, tools: [],
        mcpFile: mcp, systemPrompt: codePrompt(project, focus, instructions, store.current.fullAccess)
      }
    }
    const cwd = workdir()
    // The app's own source stays readable, so Claude can answer how Our World and its mini apps work.
    const project = projectDir()
    const reach = [...new Set([...dirs, ...(project ? [project] : [])])].filter((d) => d !== cwd)
    return {
      binary: binary(), cwd, model: chosen, dirs: reach, code: false,
      tools: enabledTools(store.current.tools), mcpFile: mcp, systemPrompt: systemPrompt(cwd, instructions, project)
    }
  }
  /** The folder a chat's Claude session lives in (the CLI keeps conversations per folder). */
  const cwdOf = (chat: Chat) => agentConfig(chat.model, [], chat.focus).cwd
  const pictures = new PictureStore(pictureFolder())
  const service: ChatService = new ChatService(agentConfig, () => store.current, (event) => {
    emit(event)
    if (event.type === 'busy') tool.setActivity(service.pending().busy.length ? 'processing' : 'idle')
  }, (title, body, chatId) => tool.notify({ title, body }, { chime: true, tag: `assistant:${chatId}`, detail: chatId }), pictures, {
    drop: (chatId) => void retries.cancel(chatId).catch((error: unknown) => console.error('Could not drop a waiting reply', error)),
    settled: (chatId, reply) => retries.settle(chatId, reply.status, reply.error ?? '')
  })
  const retries: Retries = new Retries(retryStore(), {
    resume: (chatId) => {
      tool.assertNotUpdating()
      return service.resume(chatId)
    },
    isRunning: (chatId) => service.isRunning(chatId),
    usedUp: async () => {
      // Reading the plan's usage costs nothing; when it cannot be read, sending tells.
      const found = usedUp(await claudeUsage().catch(() => []))
      return found ? `Hết lượt ${found.label}${found.resets ? `, có lại lúc ${found.resets}` : ''}` : null
    },
    online: () => net.isOnline(),
    changed: (items) => emit({ type: 'retries', retries: items }),
    now: () => new Date()
  })
  await retries.load()
  await retries.wake()
  const woke = () => void retries.wake().catch((error: unknown) => console.error('Could not wake the waiting replies', error))
  powerMonitor.on('resume', woke)
  powerMonitor.on('unlock-screen', woke)

  const { ipc } = tool
  ipc.handle('chats:list', [], () => chats.list())
  ipc.handle('chats:create', [focus], (value) => chats.create(store.current.model, value))
  ipc.handle('chats:focus', [id, focus], (chatId, value) => chats.update(chatId, { focus: value }))
  ipc.handle('chats:rename', [id, z.string().trim().min(1).max(200)], (chatId, title) => chats.update(chatId, { title }))
  ipc.handle('chats:pin', [id, z.boolean()], (chatId, pinned) => chats.update(chatId, { pinned }))
  ipc.handle('chats:model', [id, model], (chatId, chosen) => chats.update(chatId, { model: chosen }))
  ipc.handle('chats:remove', [id], async (chatId) => {
    service.stop(chatId)
    await chats.remove(chatId)
    await pictures.remove(chatId)
  })
  ipc.handle('chats:messages', [id], (chatId) => messages.list(chatId))
  ipc.handle('picture', [id, z.string().regex(PICTURE_FILE)], async (chatId, file) => {
    const { mediaType, data } = await pictures.read(chatId, file)
    return `data:${mediaType};base64,${data}`
  })
  ipc.handle('retry:list', [], () => retries.list())
  ipc.handle('retry:arm', [id], async (chatId) => {
    const last = (await messages.list(chatId)).at(-1)
    if (last?.role !== 'assistant' || last.status !== 'error') throw new Error('Cuộc này không còn câu trả lời lỗi để chạy lại, hãy gửi tin mới')
    await retries.arm(chatId, last.error ?? '')
  })
  ipc.handle('retry:cancel', [id], (chatId) => retries.cancel(chatId))
  ipc.handle('send', [id, draft], (chatId, value) => {
    tool.assertNotUpdating()
    return service.send(chatId, value)
  })
  ipc.handle('stop', [id], (chatId) => service.stop(chatId))
  ipc.handle('pending', [], () => service.pending())
  const extra = z.object({ pattern: z.string().max(300).optional(), answers: z.record(z.string().max(500), z.string().max(2000)).optional() })
  ipc.handle('answer', [id, z.enum(['allow', 'always', 'deny']), extra], (permissionId, answer, more) => service.answer(permissionId, answer, more))
  // One list for plain chats and one for code mode; a settings change may bring other skills or MCP servers.
  const commands = new Map<string, Promise<Command[]>>()
  ipc.handle('commands', [focus], (value) => {
    const kind = value ? 'code' : 'chat'
    if (!commands.has(kind)) commands.set(kind, service.commands(store.current.model, value).catch(() => []))
    return commands.get(kind)!
  })

  const update = async (patch: Partial<Settings>) => {
    const next = await store.update(patch)
    if ('mcp' in patch) mcp = writeMcp(next.mcp)
    if (patch.fullAccess) service.allowAll()
    service.closeIdle()
    commands.clear()
    return next
  }
  ipc.handle('settings:get', [], () => store.current)
  ipc.handle('settings:update', [schema.partial()], (patch) => update(patch))
  ipc.handle('settings:pick-folder', [], async () => {
    const picked = await dialog.showOpenDialog(tool.window(), { properties: ['openDirectory', 'createDirectory'], defaultPath: workdir() })
    return picked.canceled || !picked.filePaths[0] ? null : update({ workdir: picked.filePaths[0] })
  })
  ipc.handle('settings:open-folder', [], async () => {
    const folder = workdir()
    // An application is a folder too, and opening it would run it.
    if (/\.app\/*$/i.test(folder)) throw new Error('Đây là một ứng dụng, không phải thư mục: hãy chọn thư mục khác trong Cài đặt')
    const error = await shell.openPath(folder)
    if (error) throw new Error(error)
  })
  ipc.handle('settings:default-folder', [], () => defaultFolder())
  ipc.handle('project', [], () => projectDir())

  ipc.handle('desktop:installed', [], () => !!desktopApp())
  ipc.handle('desktop:open', [], () => openDesktop())
  /** A chat about to leave the app: it needs a saved conversation, no reply being written, and its own process closed (one writer at a time). */
  const handOff = async (chatId: string) => {
    const { chat, claudeSessionId } = await chats.get(chatId)
    if (!claudeSessionId) throw new Error('Cuộc này chưa có câu trả lời nào để chuyển đi')
    if (service.isRunning(chatId)) throw new Error('Đợi Claude trả lời xong rồi hãy chuyển')
    service.close(chatId)
    return { chat, sessionId: claudeSessionId, cwd: cwdOf(chat) }
  }
  ipc.handle('chats:trust', [id], async (chatId) => {
    const folder = cwdOf((await chats.get(chatId)).chat)
    return { folder, trusted: isTrusted(folder) }
  })
  ipc.handle('chats:trust-folder', [id], async (chatId) => trustFolder(cwdOf((await chats.get(chatId)).chat)))
  ipc.handle('chats:remote', [id, z.boolean()], async (chatId, on) => {
    const { chat } = await chats.get(chatId)
    if (!on) {
      if (chat.remote) await stopRemote(binary(), cwdOf(chat), chat.remote.id)
      return chats.update(chatId, { remote: null })
    }
    if (chat.remote) return chat
    const { sessionId, cwd } = await handOff(chatId)
    const remote = await startRemote(binary(), cwd, sessionId, `Our World · ${chat.title}`.slice(0, 60), chat.model)
    return chats.update(chatId, { remote })
  })

  return {
    dispose: () => {
      powerMonitor.off('resume', woke)
      powerMonitor.off('unlock-screen', woke)
      retries.dispose()
      service.dispose()
    }
  }
}

/** With replies waiting to run, the tool starts along with the app instead of when it is first opened. */
function wakeForRetries({ wake }: BackgroundContext): ToolInstance {
  void retryStore().load()
    .then((saved) => saved.items.length && wake())
    .catch((error: unknown) => console.error('Could not read the waiting replies', error))
  return { dispose() {} }
}

export const assistantMain: MainTool = { info: assistant, activate, background: wakeForRetries }
