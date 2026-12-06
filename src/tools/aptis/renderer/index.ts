import type { RendererTool } from '../../../core/renderer/tool'
import { aptis } from '../info'
import icon from './assets/icon.png'

export const aptisRenderer: RendererTool = {
  info: aptis,
  icon,
  load: () => import('./module').then((m) => m.module)
}
