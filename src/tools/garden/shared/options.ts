/** The player's customisations. Stored separately from the garden so "Replant a new garden" does not erase them. */
export const FPS_CHOICES = [15, 30, 60] as const

export interface Options {
  /** All garden notifications: all on or all off. */
  notify: boolean
  /** Frames per second while looking at the garden. */
  fps: (typeof FPS_CHOICES)[number]
  music: boolean
  /** Name of the track to loop; empty (default) or no longer existing plays the whole list in turn. */
  track: string
  /** Volume 0–1. */
  volume: number
}

export const DEFAULT_OPTIONS: Options = { notify: true, fps: 15, music: true, track: '', volume: 0.4 }
