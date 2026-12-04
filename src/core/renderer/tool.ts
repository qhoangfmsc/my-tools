import type { ComponentType } from 'react'
import type { ToolInfo } from '../shared/tool'

export interface ToolModule {
  /** Toàn bộ màn hình của tool; tự đặt <AppHeader> ở trên cùng. */
  Screen: ComponentType
  /** Chạy một lần khi mở tool lần đầu, sau khi phần nền đã sẵn sàng. */
  start(): Promise<void>
  /** Phím Esc: trả về true nếu tool đã tự xử lý (ví dụ quay lại màn trước). */
  escape?(): boolean
}

export interface RendererTool {
  info: ToolInfo
  /** URL ảnh icon hiện ở Home. */
  icon: string
  /** Nạp giao diện khi cần. */
  load(): Promise<ToolModule>
}
