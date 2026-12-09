/** Chia sẻ Vườn cây cho thiết bị khác trong phòng: khách xem cây và tưới hộ, có thời gian chờ riêng từng thiết bị. */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { ShareDenied, type Lan, type ShareContext } from '../../../core/main/lan'
import { garden } from '../info'
import { growMs, isRipe, progress, remaining, stageOf, waterCooldown, waterCut } from '../shared/game'
import { EMPTY_SHARE, helpWait, LOG_LIMIT, recordHelp, waitText, type GardenShareView, type HelpLog, type ShareState } from '../shared/help'
import { gardenService } from './service'

/** Khoá lưu: bắt đầu bằng mã mini app nên được tính vào dung lượng của Vườn cây. */
export const SHARE_KEY = `${garden.id}-share`
export const SHARE_TITLE = 'Vườn cây của mình, vào tưới giúp nhé!'

const count = z.number().min(0)
const text = z.string().max(80)
const schema = z.object({
  helps: z.record(z.string().max(80), z.object({ at: count, planted: count })),
  log: z.array(z.object({ at: count, name: text, address: text, species: text, gain: count })).max(LOG_LIMIT)
})
const action = z.object({ type: z.literal('water') })

export interface GardenShare {
  log(): Promise<HelpLog[]>
  dispose(): void
}

let instance: GardenShare | null = null

/**
 * Đăng ký bộ xử lý chia sẻ Vườn cây vào máy chủ phòng. Gọi lúc mở app (để link cũ còn dùng được) và khi mở
 * mini app; gọi lại thì dùng bản đang có.
 */
export function gardenShare(lan: Lan): GardenShare {
  if (instance) return instance
  let store: Promise<SettingsStore<ShareState>> | undefined
  const open = () => (store ??= (async () => {
    const opened = new SettingsStore<ShareState>(SHARE_KEY, schema, EMPTY_SHARE)
    await opened.load()
    return opened
  })())
  // Các lần tưới xếp hàng: hai lần bấm sát nhau của một thiết bị không được cùng lọt qua phần kiểm tra thời gian chờ.
  let queue: Promise<unknown> = Promise.resolve()

  const view = async (context: ShareContext): Promise<GardenShareView> => {
    const [service, shared] = await Promise.all([gardenService(), open()])
    const state = service.current
    const plant = state.plant
    const recent = shared.current.log.slice(0, 6).map(({ at, name, gain }) => ({ at, name, gain }))
    if (!plant) return { plant: null, pot: state.decor.pot, decor: state.decor, waitMs: 0, cooldownMs: 0, recent }
    const cut = waterCut(state)
    return {
      pot: state.decor.pot,
      decor: state.decor,
      plant: { species: plant.species, stage: stageOf(plant, context.now), progress: progress(plant, context.now), remainingMs: remaining(plant, context.now), ripe: isRipe(plant, context.now) },
      waitMs: helpWait(shared.current, context.device.keys, plant, cut, context.now),
      cooldownMs: waterCooldown(plant, cut),
      recent
    }
  }

  const water = async (context: ShareContext): Promise<GardenShareView> => {
    const [service, shared] = await Promise.all([gardenService(), open()])
    const state = service.current
    const plant = state.plant
    if (!plant) throw new ShareDenied('Chậu đang trống, chưa có cây để tưới.')
    if (isRipe(plant, context.now)) throw new ShareDenied('Cây đã lớn xong rồi, không cần tưới nữa.')
    const wait = helpWait(shared.current, context.device.keys, plant, waterCut(state), context.now)
    if (wait > 0) throw new ShareDenied(`Bạn vừa tưới rồi, ${waitText(wait)} nữa mới tưới tiếp được.`)
    await service.apply({ type: 'assist' }, 'guest')
    await shared.update(recordHelp(shared.current, context.device.keys, context.device, plant, growMs(plant.species) / 10, context.now))
    return view(context)
  }

  const off = lan.registerShare({
    kind: 'garden',
    view,
    act: (context, input) => {
      if (!action.safeParse(input).success) throw new ShareDenied('Việc này không được hỗ trợ.')
      const run = queue.then(() => water(context))
      queue = run.catch(() => {})
      return run
    }
  })

  instance = {
    log: async () => (await open()).current.log,
    dispose() {
      off()
      instance = null
    }
  }
  return instance
}
