import type { RendererTool } from '../../../core/renderer/tool'
import { assistant } from '../info'
import icon from './assets/icon.svg'

export const assistantRenderer: RendererTool = {
  info: assistant,
  icon,
  load: () => import('./module').then((m) => m.module)
}
