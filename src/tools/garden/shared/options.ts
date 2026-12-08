/** Tuỳ chỉnh của người chơi. Lưu riêng với vườn để "Trồng lại vườn mới" không xoá mất. */
export const FPS_CHOICES = [15, 30, 60] as const

export interface Options {
  /** Mọi thông báo của vườn: bật hết hoặc tắt hết. */
  notify: boolean
  /** Số khung hình mỗi giây khi đang nhìn vườn. */
  fps: (typeof FPS_CHOICES)[number]
  music: boolean
  /** Tên bài muốn lặp; trống (mặc định) hoặc không còn nữa thì phát lần lượt cả danh sách. */
  track: string
  /** Âm lượng 0–1. */
  volume: number
}

export const DEFAULT_OPTIONS: Options = { notify: true, fps: 15, music: true, track: '', volume: 0.4 }
