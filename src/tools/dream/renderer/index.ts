import type { RendererTool } from '../../../core/renderer/tool'
import { dream } from '../info'
import icon from './assets/icon.svg'

export const dreamRenderer: RendererTool = {
  info: dream,
  icon,
  load: () => import('./module').then((m) => m.module)
}
