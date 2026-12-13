/** List of the tools' background parts. To add a new tool: add one line here. */
import type { MainTool } from '../core/main/tools/types'
import { aptisMain } from './aptis/main'
import { avatarMain } from './avatar/main'
import { composeMain } from './compose/main'
import { gardenMain } from './garden/main'
import { jobSearchMain } from './job-search/main'
import { voiceAssistantMain } from './voice-assistant/main'
import { dreamMain } from './dream/main'
import { systemMonitorMain } from './system-monitor/main'
import { chatRoomMain } from './chat-room/main'
import { assistantMain } from './assistant/main'
import { musicMain } from './music/main'
import { todayMain } from './today/main'

export const mainTools: MainTool[] = [voiceAssistantMain, jobSearchMain, avatarMain, aptisMain, composeMain, gardenMain, dreamMain, systemMonitorMain, chatRoomMain, assistantMain, musicMain, todayMain]
