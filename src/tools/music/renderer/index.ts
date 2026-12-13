import type { RendererTool } from '../../../core/renderer/tool'
import { music } from '../info'
import icon from './assets/icon.svg'

export const musicRenderer: RendererTool = {
  info: music,
  icon,
  load: () => import('./module').then((m) => m.module)
}
