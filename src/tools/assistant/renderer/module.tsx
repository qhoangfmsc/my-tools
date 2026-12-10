import type { ToolModule } from '../../../core/renderer/tool'
import { Panel } from './Panel'
import { Screen } from './Screen'
import { useAssistant } from './store'

export const module: ToolModule = {
  Screen,
  Panel,
  start: () => useAssistant.getState().init(),
  // Esc leaves the history and goes back to the conversation.
  escape() {
    if (!useAssistant.getState().history) return false
    useAssistant.getState().setHistory(false)
    return true
  }
}
