import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useGarden } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useGarden.getState().init(),
  // Esc đóng quà rồi tới cửa sổ nhỏ đang mở.
  escape: () => {
    const { loot, popup, show, open } = useGarden.getState()
    if (loot) show(null)
    else if (popup) open(null)
    else return false
    return true
  }
}
