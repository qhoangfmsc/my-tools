/** List of tools shown on Home, in this order. */
import type { RendererTool } from '../core/renderer/tool'
import { aptisRenderer } from './aptis/renderer'
import { avatarRenderer } from './avatar/renderer'
import { composeRenderer } from './compose/renderer'
import { gardenRenderer } from './garden/renderer'
import { jobSearchRenderer } from './job-search/renderer'
import { voiceAssistantRenderer } from './voice-assistant/renderer'
import { dreamRenderer } from './dream/renderer'
import { systemMonitorRenderer } from './system-monitor/renderer'
import { chatRoomRenderer } from './chat-room/renderer'
import { assistantRenderer } from './assistant/renderer'
import { musicRenderer } from './music/renderer'
import { todayRenderer } from './today/renderer'

export const rendererTools: RendererTool[] = [voiceAssistantRenderer, jobSearchRenderer, avatarRenderer, aptisRenderer, composeRenderer, gardenRenderer, dreamRenderer, systemMonitorRenderer, chatRoomRenderer, assistantRenderer, musicRenderer, todayRenderer]
