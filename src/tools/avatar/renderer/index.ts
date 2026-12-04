import type { RendererTool } from '../../../core/renderer/tool'
import { avatar } from '../info'
import icon from './assets/icon.png'

export const avatarRenderer: RendererTool = {
  info: avatar,
  icon,
  load: () => import('./module').then((m) => m.module)
}
