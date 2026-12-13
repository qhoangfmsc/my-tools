import type { ToolModule } from '../../../core/renderer/tool'
import { Badge, Dropdown } from './components/Dropdown'
import { Screen } from './Screen'
import { useMusic } from './store'

export const module: ToolModule = {
  Screen,
  dropdown: { Content: Dropdown, Badge },
  start: () => useMusic.getState().init(),
  // Closes the popup, then the opened playlist.
  escape() {
    const { dialog, openId, tab, set } = useMusic.getState()
    if (dialog) set({ dialog: null })
    else if (tab === 'playlists' && openId) set({ openId: null })
    else return false
    return true
  }
}
