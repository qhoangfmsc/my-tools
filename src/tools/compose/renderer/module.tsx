import type { ToolModule } from '../../../core/renderer/tool'
import { useCore } from '../../../core/renderer/store'
import { Screen } from './Screen'
import { useCompose } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useCompose.getState().init(),
  // Khung nhỏ chỉ hiện một cột: Esc đưa từ bài hát về danh sách. Khung lớn có sẵn cả hai nên Esc để app xử lý.
  escape() {
    const { songId, select } = useCompose.getState()
    if (!songId || useCore.getState().settings.windowMode === 'window') return false
    select(null)
    return true
  }
}
