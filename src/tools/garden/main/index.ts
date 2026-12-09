import { z } from 'zod'
import type { BackgroundContext, MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { garden } from '../info'
import { locate } from './location'
import { createOptions, optionsSchema } from './options'
import { startReminder } from './reminder'
import { actionSchema } from './schema'
import { gardenService } from './service'
import { gardenShare, SHARE_TITLE } from './share'
import { startMacWidget } from './widget-mac'
import { widgetSetup } from './widget-setup'

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const service = await gardenService()
  const options = createOptions()
  await options.load()
  const { handle } = tool.ipc
  // A new player is gifted their first plant.
  handle('state:get', [], () => (service.current.started ? { ...service.current, loot: null } : service.apply({ type: 'start' }, 'app')))
  handle('state:act', [actionSchema], (action) => service.apply(action, 'app'))
  handle('location:use', [], async () => service.apply({ type: 'spot', spot: await locate() }, 'app'))
  handle('weather:get', [z.boolean()], (fresh) => service.weather(fresh))
  handle('options:get', [], () => options.current)
  handle('options:set', [optionsSchema.partial()], (patch) => options.update(patch))
  handle('widget:setup', [], () => widgetSetup())
  // Garden sharing (a link for other devices on the network): choose a room, stop, view the log of helpful waterings.
  const share = gardenShare(tool.lan)
  handle('share:info', [], async () => ({
    running: tool.lan.status().running,
    rooms: tool.lan.onlineRooms(),
    shares: tool.lan.shares('garden').map(({ id, roomId, roomName }) => ({ id, roomId, roomName })),
    log: await share.log()
  }))
  handle('share:to', [z.string().min(1).max(80)], async (roomId) => void (await tool.lan.shareTo(roomId, { kind: 'garden', title: SHARE_TITLE })))
  handle('share:stop', [z.string().min(1).max(40)], (shareId) => tool.lan.unshare(shareId))
  // When a widget or a guest watering on the owner's behalf changes the garden, the garden screen changes too.
  const unsubscribe = service.subscribe((state, from) => from !== 'app' && tool.emit(state))

  return { dispose: unsubscribe }
}

/** At app launch: reminders, link up with the macOS widget and accept guests watering for the owner. */
function background(context: BackgroundContext): ToolInstance {
  const reminder = startReminder(context)
  const macWidget = startMacWidget()
  // Registered right at app launch: a shared link can still water for the owner even if the owner has not opened Garden.
  const share = gardenShare(context.lan)
  return {
    dispose() {
      share.dispose()
      reminder.dispose()
      macWidget.dispose()
    }
  }
}

export const gardenMain: MainTool = { info: garden, activate, background }
