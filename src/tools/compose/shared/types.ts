export type MediaKind = 'none' | 'youtube' | 'file'

export interface Song {
  id: string
  title: string
  /** HTML đã lọc: chỉ còn các thẻ định dạng cho phép. */
  content: string
  mediaKind: MediaKind
  mediaRef: string
  mediaName: string
  /** Số nửa cung đổi tone của nhạc từ file. */
  semitones: number
  createdAt: string
  updatedAt: string
}

export type SongPatch = Partial<Pick<Song, 'title' | 'content' | 'semitones'>>

export interface Take {
  id: string
  songId: string
  label: string
  seconds: number
  createdAt: string
}

export const LIMITS = {
  title: 120,
  content: 200_000,
  label: 60,
  url: 300,
  /** Nhạc từ file (byte). */
  media: 200 * 1024 * 1024,
  /** Một đoạn ghi âm (giây, byte). */
  takeSeconds: 600,
  takeBytes: 120 * 1024 * 1024,
  semitones: 12
} as const

/** Định dạng Chromium giải mã được. */
export const AUDIO_TYPES = ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'oga', 'opus', 'weba', 'aif', 'aiff', 'mp4'] as const
