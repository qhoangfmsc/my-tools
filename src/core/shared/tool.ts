/** Thông tin của một tool, dùng chung cho cả main lẫn giao diện. */
export interface ToolInfo {
  /** Dùng làm tiền tố kênh IPC, khóa cài đặt: chỉ chữ thường và gạch nối. */
  id: string
  name: string
  description: string
  /** Cỡ cửa sổ mong muốn khi đang ở tool này (chỉ chế độ cửa sổ thường); ra khỏi tool thì về cỡ cũ. Không khai báo thì giữ nguyên. */
  windowSize?: { width: number; height: number }
}

export const toolChannel = (toolId: string, name: string) => `tool:${toolId}:${name}`
