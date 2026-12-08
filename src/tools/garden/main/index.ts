import { z } from 'zod'
import type { BackgroundContext, MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { garden } from '../info'
import { locate } from './location'
import { createOptions, optionsSchema } from './options'
import { startReminder } from './reminder'
import { actionSchema } from './schema'
import { gardenService } from './service'
import { startMacWidget } from './widget-mac'
import { widgetSetup } from './widget-setup'

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const service = await gardenService()
  const options = createOptions()
  await options.load()
  const { handle } = tool.ipc
  // Người mới được tặng cây đầu tiên.
  handle('state:get', [], () => (service.current.started ? { ...service.current, loot: null } : service.apply({ type: 'start' }, 'app')))
  handle('state:act', [actionSchema], (action) => service.apply(action, 'app'))
  handle('location:use', [], async () => service.apply({ type: 'spot', spot: await locate() }, 'app'))
  handle('weather:get', [z.boolean()], (fresh) => service.weather(fresh))
  handle('options:get', [], () => options.current)
  handle('options:set', [optionsSchema.partial()], (patch) => options.update(patch))
  handle('widget:setup', [], () => widgetSetup())
  const unsubscribe = service.subscribe((state, from) => from === 'widget' && tool.emit(state))

  return { dispose: unsubscribe }
}

/** Lúc mở app: nhắc giờ và nối với widget macOS. */
function background(context: BackgroundContext): ToolInstance {
  const reminder = startReminder(context)
  const macWidget = startMacWidget()
  return {
    dispose() {
      reminder.dispose()
      macWidget.dispose()
    }
  }
}

export const gardenMain: MainTool = { info: garden, activate, background }
