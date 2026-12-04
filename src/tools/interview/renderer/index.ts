import type { RendererTool } from '../../../core/renderer/tool'
import { interview } from '../info'
import icon from './assets/icon.png'

export const interviewRenderer: RendererTool = {
  info: interview,
  icon,
  load: () => import('./module').then((m) => m.module)
}
