import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { stopSpeaking } from './speech'
import { useAptis } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useAptis.getState().init(),
  escape: () => {
    stopSpeaking()
    return useAptis.getState().back()
  }
}
