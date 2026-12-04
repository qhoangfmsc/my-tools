import type { Activity } from './types'

export type EdgeSide = 'left' | 'right'

export interface EdgeState {
  out: boolean
  side: EdgeSide
  dragging: boolean
  activity: Activity
}

export interface EdgeApi {
  /** Nhấn chuột xuống tab; thả ra mà không xê dịch thì là bấm mở, ngược lại là kéo. */
  press(): void
  release(): void
  onState(listener: (state: EdgeState) => void): void
}
