import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useJobSearch } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useJobSearch.getState().init(),
  escape: () => useJobSearch.getState().back()
}
