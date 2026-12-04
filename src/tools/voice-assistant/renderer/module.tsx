import type { ToolModule } from '../../../core/renderer/tool'
import { api } from './api'
import { Screen } from './Screen'
import { useVoice } from './store'

export const module: ToolModule = {
  Screen,
  // Đăng ký ngoài React: về Home thì màn hình bị gỡ nhưng tool vẫn nhận sự kiện và phím tắt.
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
