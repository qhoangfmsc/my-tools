/** Thời gian phiên tính bằng phút, từ lúc ngừng dùng tool. 0: mỗi lần mở; -1: đến khi tắt app. */
export const SESSIONS = [
  { value: 0, label: 'Mỗi lần mở' },
  { value: 5, label: '5 phút' },
  { value: 60, label: '1 giờ' },
  { value: 1440, label: '24 giờ' },
  { value: -1, label: 'Đến khi tắt app' }
] as const
export type Session = (typeof SESSIONS)[number]['value']

export const MIN_PASSWORD = 6

export interface LockOptions {
  session: Session
}

export interface LockState {
  hasPassword: boolean
  /** Chỉ gồm những tool đang đặt khoá. */
  tools: Record<string, LockOptions & { unlocked: boolean }>
}

export const NO_LOCK: LockState = { hasPassword: false, tools: {} }

export const isLocked = (state: LockState, id: string) => state.tools[id]?.unlocked === false
