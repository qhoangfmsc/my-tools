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
  // Người mới được tặng cây đầu tiên.
  handle('state:get', [], () => (service.current.started ? { ...service.current, loot: null } : service.apply({ type: 'start' }, 'app')))
  handle('state:act', [actionSchema], (action) => service.apply(action, 'app'))
  handle('location:use', [], async () => service.apply({ type: 'spot', spot: await locate() }, 'app'))
  handle('weather:get', [z.boolean()], (fresh) => service.weather(fresh))
  handle('options:get', [], () => options.current)
  handle('options:set', [optionsSchema.partial()], (patch) => options.update(patch))
  handle('widget:setup', [], () => widgetSetup())
  // Chia sẻ vườn (link cho thiết bị khác trong mạng): chọn phòng, dừng, xem nhật ký tưới hộ.
  const share = gardenShare(tool.lan)
  handle('share:info', [], async () => ({
    running: tool.lan.status().running,
    rooms: tool.lan.onlineRooms(),
    shares: tool.lan.shares('garden').map(({ id, roomId, roomName }) => ({ id, roomId, roomName })),
    log: await share.log()
  }))
  handle('share:to', [z.string().min(1).max(80)], async (roomId) => void (await tool.lan.shareTo(roomId, { kind: 'garden', title: SHARE_TITLE })))
  handle('share:stop', [z.string().min(1).max(40)], (shareId) => tool.lan.unshare(shareId))
  // Widget hay khách tưới hộ làm vườn đổi thì màn vườn cũng đổi theo.
  const unsubscribe = service.subscribe((state, from) => from !== 'app' && tool.emit(state))

  return { dispose: unsubscribe }
}

/** Lúc mở app: nhắc giờ, nối với widget macOS và nhận khách tưới hộ. */
function background(context: BackgroundContext): ToolInstance {
  const reminder = startReminder(context)
  const macWidget = startMacWidget()
  // Đăng ký ngay lúc mở app: link đã chia sẻ vẫn tưới hộ được dù chủ vườn chưa mở Vườn cây.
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
