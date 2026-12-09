import type { RendererTool } from '../../../core/renderer/tool'
import { mayTinh } from '../info'
import icon from './assets/icon.svg'

export const mayTinhRenderer: RendererTool = {
  info: mayTinh,
  icon,
  load: () => import('./module').then((m) => m.module)
}
