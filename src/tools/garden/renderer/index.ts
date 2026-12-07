import type { RendererTool } from '../../../core/renderer/tool'
import { garden } from '../info'
import icon from './assets/icon.png'

export const gardenRenderer: RendererTool = {
  info: garden,
  icon,
  load: () => import('./module').then((m) => m.module)
}
