import type { RendererTool } from '../../../core/renderer/tool'
import { jobSearch } from '../info'
import icon from './assets/icon.png'

export const jobSearchRenderer: RendererTool = {
  info: jobSearch,
  icon,
  load: () => import('./module').then((m) => m.module)
}
