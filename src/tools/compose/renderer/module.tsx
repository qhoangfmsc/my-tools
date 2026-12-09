import type { ToolModule } from '../../../core/renderer/tool'
import { useCore } from '../../../core/renderer/store'
import { Screen } from './Screen'
import { useCompose } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useCompose.getState().init(),
  // A small frame shows one column only: Esc goes from the song back to the list. A large frame has both so Esc is left to the app.
  escape() {
    const { songId, select } = useCompose.getState()
    if (!songId || useCore.getState().settings.windowMode === 'window') return false
    select(null)
    return true
  }
}
