import type { ToolModule } from '../../../core/renderer/tool'
import { api } from './api'
import { Screen } from './Screen'
import { useVoice } from './store'

export const module: ToolModule = {
  Screen,
  // Registered outside React: going back to Home removes the screen but the tool still receives events and shortcuts.
  async start() {
    api.onEvent((event) => useVoice.getState().handle(event))
    await useVoice.getState().init()
  },
  escape() {
    const { view, setView } = useVoice.getState()
    if (view === 'live') return false
    setView('live')
    return true
  }
}
