import type { RendererTool } from '../../../core/renderer/tool'
import { ketNoi } from '../info'
import icon from './assets/icon.svg'

export const ketNoiRenderer: RendererTool = {
  info: ketNoi,
  icon,
  load: () => import('./module').then((m) => m.module)
}
