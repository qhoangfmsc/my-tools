/** Danh sách tool hiện ở Home, theo thứ tự này. */
import type { RendererTool } from '../core/renderer/tool'
import { voiceAssistantRenderer } from './voice-assistant/renderer'

export const rendererTools: RendererTool[] = [voiceAssistantRenderer]
