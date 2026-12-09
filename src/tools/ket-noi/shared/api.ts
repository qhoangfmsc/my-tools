import type { LanHostEvent, LanMessage, LanStatus } from '../../../core/shared/lan'

/** Cầu giữa giao diện host và máy chủ phòng nội bộ. */
export interface KetNoiApi {
  status(): Promise<LanStatus>
  start(): Promise<LanStatus>
  stop(): Promise<LanStatus>
  setHostName(name: string): Promise<LanStatus>
  renameRoom(roomId: string, name: string): Promise<void>
  history(roomId: string): Promise<LanMessage[]>
  say(roomId: string, text: string): Promise<void>
  /** Mời ra khỏi phòng, vào lại được. */
  kick(roomId: string, memberId: string): Promise<void>
  /** Chặn hẳn thiết bị. */
  block(memberId: string): Promise<void>
  unblock(memberId: string): Promise<void>
  onEvent(listener: (event: LanHostEvent) => void): () => void
}
