import type { RendererTool } from '../../../core/renderer/tool'
import { chatRoom } from '../info'
import icon from './assets/icon.svg'

export const chatRoomRenderer: RendererTool = {
  info: chatRoom,
  icon,
  load: () => import('./module').then((m) => m.module)
}
