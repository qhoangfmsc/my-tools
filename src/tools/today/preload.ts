import { toolInvoke } from '../../core/preload/bridge'
import { today } from './info'
import type { TodayApi } from './shared/api'

const invoke = toolInvoke(today.id)

export const todayBridge: TodayApi = {
  news: () => invoke('news'),
  brief: () => invoke('brief'),
  due: () => invoke('due'),
  hideToday: () => invoke('hide-today')
}
