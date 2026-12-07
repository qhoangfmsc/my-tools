export type MediaKind = 'none' | 'youtube' | 'file'
/** Bài mới ghi ý tưởng, rồi đang viết, rồi xong. */
/** Nháp, hoàn thành, xuất bản. */
export const STATUSES = ['draft', 'done', 'published'] as const
export type SongStatus = (typeof STATUSES)[number]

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
  status: SongStatus
  pinned: boolean
  /** Khóa của câu → giây trong nhạc nơi câu bắt đầu. */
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
  /** Bản hay nhất của câu (mỗi câu một bản). */
  best: boolean
  createdAt: string
}

export const LIMITS = {
  title: 120,
  content: 200_000,
  /** Chữ của câu hát đi cùng bản ghi. */
  label: 200,
  url: 300,
  /** Nhạc từ file (byte). */
  media: 200 * 1024 * 1024,
  /** Một đoạn ghi âm (giây, byte). */
  takeSeconds: 600,
  takeBytes: 120 * 1024 * 1024,
  semitones: 12,
  /** Số câu được gắn mốc trong một bài. */
  marks: 500,
  /** Số âm tiết tối đa của chữ tô đen để gợi ý vần. */
  rhymeSyllables: 4
} as const

/** Định dạng Chromium giải mã được. */
export const AUDIO_TYPES = ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'oga', 'opus', 'weba', 'aif', 'aiff', 'mp4'] as const
