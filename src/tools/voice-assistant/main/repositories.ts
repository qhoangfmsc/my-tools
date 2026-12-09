import type { VoiceMessage, VoiceSegment, VoiceSession } from '@prisma/client'
import { db } from '../../../core/main/database/client'
import type { Message, Segment, Session, SessionDetail } from '../shared/types'
import type { TranscribedSegment } from './speech/pipeline'

const toSession = (r: VoiceSession, preview = ''): Session => ({
  id: r.id, title: r.title, claudeSessionId: r.claudeSessionId, model: r.model, context: r.context, updatedAt: r.updatedAt.toISOString(), preview
})
const toMessage = (r: VoiceMessage): Message => ({
  id: r.id, sessionId: r.sessionId, role: r.role, content: r.content, inputType: r.inputType, model: r.model,
  status: r.status as Message['status'], error: r.error, createdAt: r.createdAt.toISOString()
})
const toSegment = (r: VoiceSegment): Segment => ({
  id: r.id, sessionId: r.sessionId, messageId: r.messageId, source: r.source, language: r.language,
  content: r.content, vietnamese: r.vietnamese, startMs: r.startMs, endMs: r.endMs, createdAt: r.createdAt.toISOString()
})

const touch = (id: string) => db().voiceSession.update({ where: { id }, data: { updatedAt: new Date() } })

export const sessions = {
  async list() {
    const rows = await db().voiceSession.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        segments: { orderBy: { createdAt: 'asc' }, take: 1, select: { content: true } },
        messages: { where: { role: 'User' }, orderBy: { createdAt: 'asc' }, take: 1, select: { content: true } }
      }
    })
    return rows.map((r) => toSession(r, r.segments[0]?.content ?? r.messages[0]?.content ?? ''))
  },
  async create(title: string) {
    return toSession(await db().voiceSession.create({ data: { title } }))
  },
  async configure(id: string, patch: { model?: string; context?: string }) {
    await db().voiceSession.update({ where: { id }, data: patch })
  },
  async get(id: string) {
    return toSession(await db().voiceSession.findUniqueOrThrow({ where: { id } }))
  },
  async open(id: string): Promise<SessionDetail> {
    const r = await db().voiceSession.findUniqueOrThrow({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } }, segments: { orderBy: { createdAt: 'asc' } } }
    })
    return { session: toSession(r), messages: r.messages.map(toMessage), segments: r.segments.map(toSegment) }
  },
  async rename(id: string, title: string) {
    await db().voiceSession.update({ where: { id }, data: { title } })
  },
  async setClaudeSession(id: string, claudeSessionId: string) {
    await db().voiceSession.update({ where: { id }, data: { claudeSessionId } })
  },
  async delete(id: string) {
    await db().voiceSession.delete({ where: { id } })
  }
}

export const segments = {
  async add(s: TranscribedSegment) {
    const [row] = await db().$transaction([
      db().voiceSegment.create({ data: { ...s, originalContent: s.content } }),
      touch(s.sessionId)
    ])
    return toSegment(row)
  },
  async unsent(sessionId: string) {
    return (
      await db().voiceSegment.findMany({ where: { sessionId, messageId: null }, orderBy: { createdAt: 'asc' } })
    ).map(toSegment)
  },
  async update(id: string, content: string) {
    return toSegment(await db().voiceSegment.update({
      where: { id, messageId: null }, data: { content, vietnamese: null }
    }))
  },
  async get(id: string) {
    return toSegment(await db().voiceSegment.findUniqueOrThrow({ where: { id } }))
  },
  async setTranslation(id: string, vietnamese: string) {
    return toSegment(await db().voiceSegment.update({ where: { id }, data: { vietnamese } }))
  },
  async delete(id: string) {
    await db().voiceSegment.deleteMany({ where: { id, messageId: null } })
  }
}

export const messages = {
  /** Creates the user + assistant pair and attaches the transcript in one transaction. */
  async createTurn(sessionId: string, content: string, prompt: string, segmentIds: string[], model: string) {
    return db().$transaction(async (tx) => {
      const user = await tx.voiceMessage.create({
        data: { sessionId, role: 'User', content, prompt, inputType: segmentIds.length ? 'Voice' : 'Text' }
      })
      if (segmentIds.length) {
        await tx.voiceSegment.updateMany({ where: { id: { in: segmentIds } }, data: { messageId: user.id } })
      }
      const assistant = await tx.voiceMessage.create({
        data: { sessionId, role: 'Assistant', content: '', model, status: 'pending', createdAt: new Date(user.createdAt.getTime() + 1) }
      })
      await tx.voiceSession.update({ where: { id: sessionId }, data: { updatedAt: new Date() } })
      return { user: toMessage(user), assistant: toMessage(assistant) }
    })
  },
  async update(id: string, data: { content?: string; model?: string; status?: Message['status']; error?: string | null }) {
    return toMessage(await db().voiceMessage.update({ where: { id }, data }))
  },
  /** The answer to redo belongs to the user turn right before it. */
  async retryTarget(assistantId: string) {
    const assistant = await db().voiceMessage.findUniqueOrThrow({ where: { id: assistantId } })
    const user = await db().voiceMessage.findFirstOrThrow({
      where: { sessionId: assistant.sessionId, role: 'User', createdAt: { lt: assistant.createdAt } },
      orderBy: { createdAt: 'desc' }
    })
    return { assistant: toMessage(assistant), content: user.content, fromVoice: user.inputType === 'Voice' }
  },
  /** A request left unfinished from the previous run is marked as an error so it can be retried. */
  async failStale() {
    await db().voiceMessage.updateMany({
      where: { status: { in: ['pending', 'streaming'] } },
      data: { status: 'error', error: 'App đã đóng khi đang xử lý' }
    })
  }
}
