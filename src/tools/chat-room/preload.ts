import { subscribe, toolInvoke } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { chatRoom } from './info'
import type { ChatRoomApi } from './shared/api'

const invoke = toolInvoke(chatRoom.id)

export const chatRoomBridge: ChatRoomApi = {
  status: () => invoke('status'),
  start: () => invoke('start'),
  stop: () => invoke('stop'),
  setHostName: (name) => invoke('host:name', name),
  renameRoom: (roomId, name) => invoke('room:rename', roomId, name),
  history: (roomId) => invoke('room:history', roomId),
  say: (roomId, text) => invoke('room:say', roomId, text),
  clearHistory: (roomId) => invoke('room:clear', roomId),
  kick: (roomId, memberId) => invoke('member:kick', roomId, memberId),
  block: (memberId) => invoke('member:block', memberId),
  unblock: (memberId) => invoke('member:unblock', memberId),
  onEvent: (listener) => subscribe(toolChannel(chatRoom.id, 'event'), listener)
}
