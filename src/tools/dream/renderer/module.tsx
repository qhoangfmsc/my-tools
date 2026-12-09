import { useCore } from '../../../core/renderer/store'
import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useDream } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useDream.getState().init(),
  escape() {
    const { reading, picking, viewing, tab, dreamId, read, setPicking, setViewing, openTab, select } = useDream.getState()
    // Đang trình chiếu thì Esc chỉ thoát toàn màn hình.
    if (document.fullscreenElement) return (void document.exitFullscreen(), true)
    const { portrait, closePortrait } = useDream.getState()
    if (portrait) return (closePortrait(), true)
    if (viewing) return (setViewing(null), true)
    if (picking) return (setPicking(null), true)
    if (reading) return (read(null), true)
    if (tab !== 'dreams') return (openTab('dreams'), true)
    if (!dreamId || useCore.getState().settings.windowMode === 'window') return false
    select(null)
    return true
  }
}
