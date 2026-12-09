import type { Folder, Places } from './arrange'
import type { LockState } from './lock'

/** window: cửa sổ app bình thường; overlay: khung nhỏ luôn nổi, ẩn thì thành tab mép màn hình. */
export type WindowMode = 'window' | 'overlay'

/** Việc một tool đang làm nền: quyết định chấm báo ở tab mép, nhãn ở Home và chặn cập nhật. */
export type Activity = 'idle' | 'recording' | 'processing'

/** Trang trí lễ hội cho khung chào ở trang chủ và màn chuyển cảnh khi mở mini app. */
export const EFFECTS = ['none', 'tet', 'trungthu', 'halloween', 'noel', 'snow'] as const
export type Effect = (typeof EFFECTS)[number]

export interface CoreSettings {
  windowMode: WindowMode
  shortcutToggle: string
  /** Mini app được đánh sao. */
  starredTools: string[]
  /** Thư mục ở màn chào, không kể khung "Tất cả". */
  folders: Folder[]
  /** Thư mục và thứ tự của từng mini app. */
  appPlaces: Places
  effect: Effect
}

export const DEFAULT_CORE_SETTINGS: CoreSettings = {
  windowMode: 'window',
  shortcutToggle: 'Control+Shift+T',
  starredTools: [],
  folders: [],
  appPlaces: {},
  effect: 'none'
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

/** Chỗ app chiếm trên đĩa, tính bằng byte. */
export interface StorageSize {
  /** Gói app đã cài; null ở bản chạy thử. */
  app: number | null
  /** Thư mục dữ liệu: cơ sở dữ liệu, model, bản ghi âm, bộ nhớ đệm. */
  data: number
}

/** Dữ liệu của một mini app, tính bằng byte. */
export interface ToolStorage {
  id: string
  name: string
  /** Cơ sở dữ liệu: bảng riêng của app và cài đặt. */
  database: number
  /** File riêng: ảnh, âm thanh, bản ghi… */
  files: number
  total: number
}

export interface StorageBreakdown {
  /** Gói app đã cài; null ở bản chạy thử. */
  app: number | null
  tools: ToolStorage[]
  /** Phần không thuộc mini app nào: model dùng chung, cơ sở dữ liệu chung, bộ nhớ đệm. */
  shared: { label: string; bytes: number }[]
  /** Gói app + thư mục dữ liệu: đúng con số ở Cài đặt. */
  total: number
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
  /** Cửa sổ chính vừa ẩn hay hiện, để giao diện dừng hoạt ảnh khi không ai thấy. */
  | { type: 'window'; shown: boolean }
