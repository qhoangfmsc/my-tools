import type { AvatarSettings, AvatarState, Expression } from './types'

export interface AvatarApi {
  get(): Promise<AvatarState>
  update(patch: Partial<AvatarSettings>): Promise<void>
  express(expression: Expression): Promise<void>
  setOpen(open: boolean): Promise<void>
  /** Cho cả khung xem trước lẫn cửa sổ nhân vật diễn một bước xem thử; null để dừng. */
  demo(step: number | null): Promise<void>
  /** Xin quyền micro của macOS; false nếu bị từ chối. */
  requestMic(): Promise<boolean>
  onState(listener: (state: AvatarState) => void): () => void
}
