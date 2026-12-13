import type { RendererTool } from '../../../core/renderer/tool'
import { today } from '../info'
import icon from './assets/icon.svg'

export const todayRenderer: RendererTool = {
  info: today,
  icon,
  load: () => import('./module').then((m) => m.module)
}
