/** Cầu IPC của các tool; mỗi khóa thành một biến trên window. */
import { aptisBridge } from './aptis/preload'
import { avatarBridge } from './avatar/preload'
import { composeBridge } from './compose/preload'
import { gardenBridge } from './garden/preload'
import { interviewBridge } from './interview/preload'
import { voiceBridge } from './voice-assistant/preload'
import { dreamBridge } from './dream/preload'
import { mayTinhBridge } from './may-tinh/preload'
import { ketNoiBridge } from './ket-noi/preload'

export const toolBridges = { voice: voiceBridge, interview: interviewBridge, avatar: avatarBridge, aptis: aptisBridge, compose: composeBridge, garden: gardenBridge, dream: dreamBridge, mayTinh: mayTinhBridge, ketNoi: ketNoiBridge }
