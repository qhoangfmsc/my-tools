import type { AssistantChat, AssistantMessage } from '@prisma/client'
import { db } from '../../../core/main/database/client'
import { CLAUDE_MODELS, type ClaudeModel } from '../../../core/shared/models'
import { INTERRUPTED } from '../shared/retry'
import type { Block, Chat, Message, MessageStatus, Remote, Usage } from '../shared/types'

const list = (json: string): string[] => {
  try {
    const value: unknown = JSON.parse(json)
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

const blocksOf = (json: string): Block[] => {
  try {
    const value: unknown = JSON.parse(json)
    return Array.isArray(value) ? (value as Block[]) : []
  } catch {
    return []
  }
}

const remoteOf = (json: string): Remote | null => {
  try {
    const value = JSON.parse(json) as Partial<Remote> | null
    return value && typeof value.id === 'string' ? { id: value.id, url: typeof value.url === 'string' ? value.url : null } : null
  } catch {
    return null
  }
}

const usageOf = (json: string): Usage | null => {
  try {
    const value = JSON.parse(json) as Partial<Usage> | null
    const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
    return value && typeof value === 'object' ? { cost: n(value.cost), output: n(value.output), context: n(value.context), window: n(value.window) } : null
  } catch {
    return null
  }
}

const modelOf = (id: string): ClaudeModel => CLAUDE_MODELS.find((m) => m.id === id)?.id ?? 'sonnet'

const toChat = (row: AssistantChat): Chat => ({
  id: row.id,
  title: row.title,
  model: modelOf(row.model),
  pinned: row.pinned,
  preview: row.preview,
  focus: row.focus,
  resumable: !!row.claudeSessionId,
  remote: remoteOf(row.remote),
  allowed: list(row.allowed),
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString()
})

const toMessage = (row: AssistantMessage): Message => ({
  id: row.id,
  chatId: row.chatId,
  role: row.role === 'user' ? 'user' : 'assistant',
  blocks: blocksOf(row.blocks),
  status: row.status as MessageStatus,
  error: row.error,
  model: row.model,
  usage: row.usage ? usageOf(row.usage) : null,
  createdAt: row.createdAt.toISOString()
})

export const chats = {
  async list(): Promise<Chat[]> {
    return (await db().assistantChat.findMany({ orderBy: { updatedAt: 'desc' } })).map(toChat)
  },
  async get(id: string) {
    const row = await db().assistantChat.findUniqueOrThrow({ where: { id } })
    return { chat: toChat(row), claudeSessionId: row.claudeSessionId, folders: list(row.folders) }
  },
  async create(model: ClaudeModel, focus: string): Promise<Chat> {
    return toChat(await db().assistantChat.create({ data: { title: 'Cuộc trò chuyện mới', model, focus } }))
  },
  async update(id: string, data: { title?: string; pinned?: boolean; model?: string; focus?: string; preview?: string; claudeSessionId?: string | null; folders?: string[]; allowed?: string[]; remote?: Remote | null }): Promise<Chat> {
    const { folders, allowed, remote, ...rest } = data
    return toChat(await db().assistantChat.update({
      where: { id },
      data: { ...rest, ...(folders && { folders: JSON.stringify(folders) }), ...(allowed && { allowed: JSON.stringify(allowed) }), ...(remote !== undefined && { remote: remote ? JSON.stringify(remote) : '' }) }
    }))
  },
  async remove(id: string): Promise<void> {
    await db().assistantChat.delete({ where: { id } })
  }
}

export const messages = {
  async list(chatId: string): Promise<Message[]> {
    return (await db().assistantMessage.findMany({ where: { chatId }, orderBy: { createdAt: 'asc' } })).map(toMessage)
  },
  async count(chatId: string): Promise<number> {
    return db().assistantMessage.count({ where: { chatId } })
  },
  async create(chatId: string, role: Message['role'], blocks: Block[], status: MessageStatus, model: string | null): Promise<Message> {
    return toMessage(await db().assistantMessage.create({ data: { chatId, role, blocks: JSON.stringify(blocks), status, model } }))
  },
  async save(message: Message): Promise<Message> {
    const { id, blocks, status, error, model, usage } = message
    return toMessage(await db().assistantMessage.update({ where: { id }, data: { blocks: JSON.stringify(blocks), status, error, model, usage: usage ? JSON.stringify(usage) : '' } }))
  },
  /** Replies left half-written when the app quit are marked as failed, so they can be run again. */
  async closeUnfinished(): Promise<void> {
    await db().assistantMessage.updateMany({ where: { status: 'streaming' }, data: { status: 'error', error: INTERRUPTED } })
  }
}
