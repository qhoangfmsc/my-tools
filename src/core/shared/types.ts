import type { LockState } from './lock'

/** window: cửa sổ app bình thường; overlay: khung nhỏ luôn nổi, ẩn thì thành tab mép màn hình. */
export type WindowMode = 'window' | 'overlay'

/** Việc một tool đang làm nền: quyết định chấm báo ở tab mép, nhãn ở Home và chặn cập nhật. */
export type Activity = 'idle' | 'recording' | 'processing'

export interface CoreSettings {
  windowMode: WindowMode
  shortcutToggle: string
  /** Mã tool theo thứ tự muốn hiện ở màn chào; tool chưa có tên ở đây xếp cuối. */
  toolOrder: string[]
  /** Tool được đánh sao: luôn đứng trước. */
  starredTools: string[]
}

export const DEFAULT_CORE_SETTINGS: CoreSettings = {
  windowMode: 'window',
  shortcutToggle: 'Control+Shift+T',
  toolOrder: [],
  starredTools: []
}

export interface Diagnostic {
  name: string
  status: 'ready' | 'missing' | 'setup'
  detail: string
  fix?: string
}

export interface ShortcutStatus {
  /** "core" hoặc mã tool. */
  group: string
  action: string
  accelerator: string
  ok: boolean
}

export interface UpdateStatus {
  /** unsupported: bản dev, hoặc không tìm thấy thư mục dự án. */
  state: 'unsupported' | 'current' | 'available' | 'updating' | 'failed'
  version: string
  builtAt: string
  error: string | null
}

export type CoreEvent =
  | { type: 'lock'; state: LockState }
  | { type: 'update'; status: UpdateStatus }
  | { type: 'activity'; toolId: string; state: Activity }
  /** Người dùng bấm vào thông báo của tool. */
  | { type: 'open-tool'; toolId: string }
