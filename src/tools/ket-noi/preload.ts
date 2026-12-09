import { call, subscribe } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { ketNoi } from './info'
import type { KetNoiApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(ketNoi.id, name), ...args)

export const ketNoiBridge: KetNoiApi = {
  status: () => invoke('status'),
  start: () => invoke('start'),
  stop: () => invoke('stop'),
  setHostName: (name) => invoke('host:name', name),
  renameRoom: (roomId, name) => invoke('room:rename', roomId, name),
  history: (roomId) => invoke('room:history', roomId),
  say: (roomId, text) => invoke('room:say', roomId, text),
  kick: (roomId, memberId) => invoke('member:kick', roomId, memberId),
  block: (memberId) => invoke('member:block', memberId),
  unblock: (memberId) => invoke('member:unblock', memberId),
  onEvent: (listener) => subscribe(toolChannel(ketNoi.id, 'event'), listener)
}
