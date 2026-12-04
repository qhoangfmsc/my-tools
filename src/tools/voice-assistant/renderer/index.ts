import type { RendererTool } from '../../../core/renderer/tool'
import { voiceAssistant } from '../info'
import icon from './assets/icon.png'

export const voiceAssistantRenderer: RendererTool = {
  info: voiceAssistant,
  icon,
  load: () => import('./module').then((m) => m.module)
}
