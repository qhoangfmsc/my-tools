import type { ToolInfo } from '../../core/shared/tool'

export const dream: ToolInfo = {
  id: 'dream',
  name: 'Nhật ký giấc mơ',
  description: 'Kể lại giấc mơ, AI dựng thành truyện tranh động',
  // Writing the narration and reading story pages needs plenty of room.
  windowSize: { width: 1240, height: 860 }
}
