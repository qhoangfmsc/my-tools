import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useKetNoi } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useKetNoi.getState().init()
}
