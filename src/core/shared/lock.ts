/** Session time in minutes, from when the tool stops being used. 0: every open; -1: until the app quits. */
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
  /** Includes only the tools that have a lock set. */
  tools: Record<string, LockOptions & { unlocked: boolean }>
}

export const NO_LOCK: LockState = { hasPassword: false, tools: {} }

export const isLocked = (state: LockState, id: string) => state.tools[id]?.unlocked === false
