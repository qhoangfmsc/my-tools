import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useGarden } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useGarden.getState().init(),
  // Esc closes the gift and then the small window that is open.
  escape: () => {
    const { loot, popup, show, open } = useGarden.getState()
    if (loot) show(null)
    else if (popup) open(null)
    else return false
    return true
  }
}
