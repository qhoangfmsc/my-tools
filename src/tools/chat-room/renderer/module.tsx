import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { useChatRoom } from './store'

export const module: ToolModule = {
  Screen,
  start: () => useChatRoom.getState().init()
}
