import type { RendererTool } from '../../../core/renderer/tool'
import { systemMonitor } from '../info'
import icon from './assets/icon.svg'

export const systemMonitorRenderer: RendererTool = {
  info: systemMonitor,
  icon,
  load: () => import('./module').then((m) => m.module)
}
