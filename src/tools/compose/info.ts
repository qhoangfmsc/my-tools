import type { ToolInfo } from '../../core/shared/tool'

export const compose: ToolInfo = {
  id: 'compose',
  name: 'Sáng tác',
  description: 'Soạn lời bài hát, gắn nhạc từ YouTube hoặc file, đổi tone, ghi âm từng câu',
  // Writing lyrics, music and recordings needs more room than the default size.
  windowSize: { width: 1240, height: 860 }
}
