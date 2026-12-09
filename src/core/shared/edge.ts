import type { Activity } from './types'

export type EdgeSide = 'left' | 'right'

export interface EdgeState {
  out: boolean
  side: EdgeSide
  dragging: boolean
  activity: Activity
}

export interface EdgeApi {
  /** Mouse pressed down on the tab; released without moving it is a click to open, otherwise it is a drag. */
  press(): void
  release(): void
  onState(listener: (state: EdgeState) => void): void
}
