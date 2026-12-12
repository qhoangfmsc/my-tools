import { z } from 'zod'
import { batchMessages, chatNotices } from '../../../core/shared/chat'
import { HOST_ID, LAN_LIMITS } from '../../../core/shared/lan'
import type { BackgroundContext, MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { chatRoom } from '../info'
import { roomTag } from '../shared/api'

const roomId = z.string().min(1).max(80)
const memberId = z.string().regex(/^[0-9a-f]{8}$/)
const name = z.string().max(200)
const text = z.string().max(LAN_LIMITS.text * 4)

/** The mini app is only a management UI; the server lives in the app shell (`ToolContext.lan`) so other mini apps can share too. */
async function activate(tool: ToolContext): Promise<ToolInstance> {
  const { lan, ipc } = tool
  ipc.handle('status', [], () => lan.status())
  ipc.handle('start', [], () => lan.start())
  ipc.handle('stop', [], () => lan.stop())
  ipc.handle('host:name', [name], (value) => lan.setHostName(value))
  ipc.handle('room:rename', [roomId, name], (id, value) => lan.renameRoom(id, value))
  ipc.handle('room:history', [roomId], (id) => lan.history(id))
  ipc.handle('room:clear', [roomId], (id) => lan.clearHistory(id))
  ipc.handle('room:say', [roomId, text], (id, value) => lan.say(id, value))
  ipc.handle('member:kick', [roomId, memberId], (id, member) => lan.kick(id, member))
  ipc.handle('member:block', [memberId], (member) => lan.block(member))
  ipc.handle('member:unblock', [memberId], (member) => lan.unblock(member))
  const unsubscribe = lan.subscribe((event) => tool.emit(event))
  return { dispose: unsubscribe }
}

/**
 * From app launch: messages from others become notifications. Messages arriving close together are announced as one batch
 * ("n new messages" when there are many). In front: a card inside the app; otherwise an operating system notification.
 */
function notifyMessages({ lan, notify }: BackgroundContext): ToolInstance {
  const roomName = (roomId: string) => lan.status().rooms.find((r) => r.id === roomId)?.name ?? 'Phòng chat'
  const batch = batchMessages((messages) => {
    for (const notice of chatNotices(messages, roomName)) notify({ title: notice.title, body: notice.body }, { chime: true, tag: roomTag(notice.roomId), detail: notice.roomId })
  })
  const unsubscribe = lan.subscribe((event) => event.type === 'message' && event.message.from !== HOST_ID && batch.add([event.message]))
  return {
    dispose() {
      unsubscribe()
      batch.dispose()
    }
  }
}

export const chatRoomMain: MainTool = { info: chatRoom, activate, background: notifyMessages }
