import type { BrowserWindow } from 'electron'
import type { ToolInfo } from '../../shared/tool'
import type { Activity } from '../../shared/types'
import type { Lan } from '../lan'
import type { Ipc } from '../ipc'
import type { ShortcutBinding } from '../shortcuts'

/** Những gì khung app đưa cho một tool. Tool không đụng trực tiếp vào cửa sổ, tray hay tool khác. */
export interface ToolContext {
  ipc: Ipc
  window: () => BrowserWindow
  /** Gửi sự kiện tới giao diện của tool. */
  emit(event: unknown): void
  setActivity(state: Activity): void
  setShortcuts(bindings: ShortcutBinding[]): void
  /** Ném lỗi nếu app đang cập nhật (không nên bắt đầu việc mới). */
  assertNotUpdating(): void
  /** Máy chủ phòng nội bộ: chat và chia sẻ cho thiết bị khác trong cùng mạng. */
  lan: Lan
}

export interface ToolInstance {
  dispose(): void
}

export interface BackgroundContext {
  /** Thông báo của hệ điều hành; bấm vào thì mở app đúng tool này. */
  notify(message: { title: string; body: string }): void
  /** Máy chủ phòng nội bộ: đăng ký chia sẻ ngay từ lúc mở app để link cũ còn dùng được. */
  lan: Lan
}

export interface MainTool {
  info: ToolInfo
  /** Chỉ gọi khi người dùng mở tool lần đầu, nên tool chưa dùng không tốn tài nguyên. */
  activate(context: ToolContext): Promise<ToolInstance>
  /** Việc rất nhẹ cần chạy từ lúc mở app, ví dụ nhắc giờ. */
  background?(context: BackgroundContext): ToolInstance
}
