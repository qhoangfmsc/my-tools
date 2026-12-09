import { subscribe, toolInvoke } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { avatar } from './info'
import type { AvatarApi } from './shared/api'

const invoke = toolInvoke(avatar.id)

export const avatarBridge: AvatarApi = {
  get: () => invoke('get'),
  update: (patch) => invoke('update', patch),
  express: (expression) => invoke('express', expression),
  setOpen: (open) => invoke('setOpen', open),
  demo: (step) => invoke('demo', step),
  onState: (listener) => subscribe(toolChannel(avatar.id, 'event'), listener)
}
