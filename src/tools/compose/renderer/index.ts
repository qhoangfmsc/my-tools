import type { RendererTool } from '../../../core/renderer/tool'
import { compose } from '../info'
import icon from './assets/icon.png'

export const composeRenderer: RendererTool = {
  info: compose,
  icon,
  load: () => import('./module').then((m) => m.module)
}
