/** Cầu IPC của các tool; mỗi khóa thành một biến trên window. */
import { voiceBridge } from './voice-assistant/preload'

export const toolBridges = { voice: voiceBridge }
