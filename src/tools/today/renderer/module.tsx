import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { Startup } from './Startup'

export const module: ToolModule = {
  Screen,
  Startup,
  start: async () => {}
}
