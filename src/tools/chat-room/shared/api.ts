import type { LanHostEvent, LanMessage, LanStatus } from '../../../core/shared/lan'

/** Bridge between the host UI and the internal room server. */
export interface ChatRoomApi {
  status(): Promise<LanStatus>
  start(): Promise<LanStatus>
  stop(): Promise<LanStatus>
  setHostName(name: string): Promise<LanStatus>
  renameRoom(roomId: string, name: string): Promise<void>
  history(roomId: string): Promise<LanMessage[]>
  say(roomId: string, text: string): Promise<void>
  /** Kick out of the room, can rejoin. */
  kick(roomId: string, memberId: string): Promise<void>
  /** Block the device outright. */
  block(memberId: string): Promise<void>
  unblock(memberId: string): Promise<void>
  onEvent(listener: (event: LanHostEvent) => void): () => void
}
