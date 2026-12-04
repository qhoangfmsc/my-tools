import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useAvatar } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useAvatar.getState().init()
}
