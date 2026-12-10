/** List of the tools' background parts. To add a new tool: add one line here. */
import type { MainTool } from '../core/main/tools/types'
import { aptisMain } from './aptis/main'
import { avatarMain } from './avatar/main'
import { composeMain } from './compose/main'
import { gardenMain } from './garden/main'
import { interviewMain } from './interview/main'
import { voiceAssistantMain } from './voice-assistant/main'
import { dreamMain } from './dream/main'
import { systemMonitorMain } from './system-monitor/main'
import { chatRoomMain } from './chat-room/main'
import { assistantMain } from './assistant/main'

export const mainTools: MainTool[] = [voiceAssistantMain, interviewMain, avatarMain, aptisMain, composeMain, gardenMain, dreamMain, systemMonitorMain, chatRoomMain, assistantMain]
