import type { ToolInfo } from '../../core/shared/tool'

export const assistant: ToolInfo = {
  id: 'assistant',
  name: 'Claude',
  description: 'Trò chuyện với Claude, sửa code và giao diện các mini app ngay tại đây',
  notices: 'Báo khi Claude trả lời xong, gặp lỗi hoặc đang chờ bạn cho phép',
  panel: { title: 'Claude', hint: 'Khung chat bên phải, dùng ở mọi màn hình', key: 'j' }
}
