import { call, subscribe } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { avatar } from './info'
import type { AvatarApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(avatar.id, name), ...args)

export const avatarBridge: AvatarApi = {
  get: () => invoke('get'),
  update: (patch) => invoke('update', patch),
  express: (expression) => invoke('express', expression),
  setOpen: (open) => invoke('setOpen', open),
  demo: (step) => invoke('demo', step),
  requestMic: () => invoke('requestMic'),
  onState: (listener) => subscribe(toolChannel(avatar.id, 'event'), listener)
}
