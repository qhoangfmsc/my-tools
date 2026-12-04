/** window: cửa sổ app bình thường; overlay: khung nhỏ luôn nổi, ẩn thì thành tab mép màn hình. */
export type WindowMode = 'window' | 'overlay'

/** Việc một tool đang làm nền: quyết định chấm báo ở tab mép, nhãn ở Home và chặn cập nhật. */
export type Activity = 'idle' | 'recording' | 'processing'

export interface CoreSettings {
  windowMode: WindowMode
  shortcutToggle: string
}

export const DEFAULT_CORE_SETTINGS: CoreSettings = {
  windowMode: 'window',
  shortcutToggle: 'Control+Shift+T'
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
  | { type: 'update'; status: UpdateStatus }
  | { type: 'activity'; toolId: string; state: Activity }
