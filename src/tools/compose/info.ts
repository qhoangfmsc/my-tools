import type { ToolInfo } from '../../core/shared/tool'

export const compose: ToolInfo = {
  id: 'compose',
  name: 'Sáng tác',
  description: 'Soạn lời bài hát, gắn nhạc từ YouTube hoặc file, đổi tone, ghi âm từng câu',
  // Soạn lời, nhạc và các bản ghi cần nhiều chỗ hơn cỡ mặc định.
  windowSize: { width: 1240, height: 860 }
}
