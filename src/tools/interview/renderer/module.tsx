import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useInterview } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useInterview.getState().init(),
  escape: () => useInterview.getState().back()
}
