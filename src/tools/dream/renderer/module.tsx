import { useCore } from '../../../core/renderer/store'
import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useDream } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useDream.getState().init(),
  escape() {
    const { reading, tab, dreamId, read, openTab, select } = useDream.getState()
    if (reading) return (read(null), true)
    if (tab === 'people') return (openTab('dreams'), true)
    if (!dreamId || useCore.getState().settings.windowMode === 'window') return false
    select(null)
    return true
  }
}
