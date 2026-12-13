import type { HiddenSource } from '../../../core/shared/sounds'

/**
 * `file`: a copy in the data folder. `stream`: an audio address played inside the app. `page`: a web page opened in the browser.
 * `shared`: a file another mini app holds.
 */
export type TrackKind = 'file' | 'stream' | 'page' | 'shared'
export type Repeat = 'off' | 'all' | 'one'

export interface Track {
  id: string
  title: string
  artist: string
  kind: TrackKind
  /** `file`: the file name inside the music folder; `stream`, `page`: an https address; otherwise the key. */
  source: string
  /** Where it came from, shown to the user. */
  origin: string
  /** Belongs to another mini app: it can be played and put in playlists, not renamed or deleted here. */
  managed: boolean
  /** Seconds, 0 until the song has been played once. */
  duration: number
}

export interface Library {
  tracks: Track[]
  /** Mini apps whose music cannot be shown right now. */
  hidden: HiddenSource[]
}

export interface Playlist {
  id: string
  name: string
  /** In playing order. */
  trackIds: string[]
}

export interface Prefs {
  volume: number
  repeat: Repeat
  shuffle: boolean
  /** The song on the player when the app was closed. */
  lastId: string
}

export const DEFAULT_PREFS: Prefs = { volume: 0.8, repeat: 'off', shuffle: false, lastId: '' }

/** A song found online, not saved yet. */
export interface Found {
  id: string
  title: string
  artist: string
  duration: number
}

export const AUDIO_TYPES = ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus'] as const

export const LIMITS = { name: 160, url: 2000, query: 100, file: 200 * 1024 * 1024 }
