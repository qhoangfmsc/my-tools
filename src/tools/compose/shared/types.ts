export type MediaKind = 'none' | 'youtube' | 'file'
/** A new song holds an idea, then is being written, then finished. */
/** Draft, completed, published. */
export const STATUSES = ['draft', 'done', 'published'] as const
export type SongStatus = (typeof STATUSES)[number]

export interface Song {
  id: string
  title: string
  /** Filtered HTML: only the allowed formatting tags remain. */
  content: string
  mediaKind: MediaKind
  mediaRef: string
  mediaName: string
  /** Number of semitones to shift the key of music from a file. */
  semitones: number
  status: SongStatus
  pinned: boolean
  /** Line key → second in the music where the line starts. */
  marks: Record<string, number>
  createdAt: string
  updatedAt: string
}

export type SongPatch = Partial<Pick<Song, 'title' | 'content' | 'semitones' | 'status' | 'pinned' | 'marks'>>

export interface Take {
  id: string
  songId: string
  label: string
  seconds: number
  /** A line's best take (one per line). */
  best: boolean
  createdAt: string
}

export const LIMITS = {
  title: 120,
  content: 200_000,
  /** The text of the sung line that goes with a take. */
  label: 200,
  url: 300,
  /** Music from a file (bytes). */
  media: 200 * 1024 * 1024,
  /** One recording (seconds, bytes). */
  takeSeconds: 600,
  takeBytes: 120 * 1024 * 1024,
  semitones: 12,
  /** Number of lines with a mark in a song. */
  marks: 500,
  /** Maximum syllables of highlighted text for rhyme suggestions. */
  rhymeSyllables: 4
} as const

/** Formats Chromium can decode. */
export const AUDIO_TYPES = ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'oga', 'opus', 'weba', 'aif', 'aiff', 'mp4'] as const
