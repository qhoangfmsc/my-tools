/** Thông tin của một tool, dùng chung cho cả main lẫn giao diện. */
export interface ToolInfo {
  /** Dùng làm tiền tố kênh IPC, khóa cài đặt: chỉ chữ thường và gạch nối. */
  id: string
  name: string
  description: string
}

export const toolChannel = (toolId: string, name: string) => `tool:${toolId}:${name}`
