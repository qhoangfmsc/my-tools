/** Danh sách tool hiện ở Home, theo thứ tự này. */
import type { RendererTool } from '../core/renderer/tool'
import { aptisRenderer } from './aptis/renderer'
import { avatarRenderer } from './avatar/renderer'
import { composeRenderer } from './compose/renderer'
import { gardenRenderer } from './garden/renderer'
import { interviewRenderer } from './interview/renderer'
import { voiceAssistantRenderer } from './voice-assistant/renderer'
import { dreamRenderer } from './dream/renderer'
import { mayTinhRenderer } from './may-tinh/renderer'
import { ketNoiRenderer } from './ket-noi/renderer'

export const rendererTools: RendererTool[] = [voiceAssistantRenderer, interviewRenderer, avatarRenderer, aptisRenderer, composeRenderer, gardenRenderer, dreamRenderer, mayTinhRenderer, ketNoiRenderer]
