/** Minutes without any use after which a tool locks itself. 0: as soon as it is left; -1: never, until the app quits. */
export const SESSIONS = [
  { value: 0, label: 'Vừa rời app' },
  { value: 1, label: '1 phút' },
  { value: 5, label: '5 phút' },
  { value: 15, label: '15 phút' },
  { value: 30, label: '30 phút' },
  { value: 60, label: '1 giờ' },
  { value: 1440, label: '24 giờ' },
  { value: -1, label: 'Không tự khoá' }
] as const
export type Session = (typeof SESSIONS)[number]['value']

export const MIN_PASSWORD = 6

/** The lock on the whole app: stored and checked like a tool's lock, under an id no tool uses. */
export const APP_LOCK = 'our-world'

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
