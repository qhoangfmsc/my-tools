/** Danh sách phần chạy nền của các tool. Thêm tool mới: thêm một dòng ở đây. */
import type { MainTool } from '../core/main/tools/types'
import { aptisMain } from './aptis/main'
import { avatarMain } from './avatar/main'
import { composeMain } from './compose/main'
import { gardenMain } from './garden/main'
import { interviewMain } from './interview/main'
import { voiceAssistantMain } from './voice-assistant/main'
import { dreamMain } from './dream/main'
import { mayTinhMain } from './may-tinh/main'
import { ketNoiMain } from './ket-noi/main'

export const mainTools: MainTool[] = [voiceAssistantMain, interviewMain, avatarMain, aptisMain, composeMain, gardenMain, dreamMain, mayTinhMain, ketNoiMain]
