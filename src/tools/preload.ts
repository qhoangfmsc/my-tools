/** IPC bridge of the tools; each key becomes a variable on window. */
import { aptisBridge } from './aptis/preload'
import { avatarBridge } from './avatar/preload'
import { composeBridge } from './compose/preload'
import { gardenBridge } from './garden/preload'
import { interviewBridge } from './interview/preload'
import { voiceBridge } from './voice-assistant/preload'
import { dreamBridge } from './dream/preload'
import { systemMonitorBridge } from './system-monitor/preload'
import { chatRoomBridge } from './chat-room/preload'
import { assistantBridge } from './assistant/preload'

export const toolBridges = { voice: voiceBridge, interview: interviewBridge, avatar: avatarBridge, aptis: aptisBridge, compose: composeBridge, garden: gardenBridge, dream: dreamBridge, systemMonitor: systemMonitorBridge, chatRoom: chatRoomBridge, assistant: assistantBridge }
