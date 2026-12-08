/**
 * Dữ liệu cho widget macOS. Widget không biết luật chơi: ở đây tính sẵn mọi mốc trong 24 giờ tới
 * (cây qua giai đoạn mới, tưới lại được, đổi buổi, đổi thời tiết), mỗi mốc là một bộ hình để xếp chồng.
 */
import { speciesById } from './catalog'
import { growMs, isRipe, nextSeedAt, stageOf, waterCut, waterIn, type Garden } from './game'
import { periodOf, type Forecast, type Sky } from './weather'

export interface WidgetEntry {
  /** Từ lúc nào (ms) thì hiện mốc này. */
  at: number
  /** Nền: `<buổi>-<trời>`. */
  sky: string
  night: boolean
  /** Tên hình xếp từ dưới lên, xuất sẵn bởi widget-mac/art.tsx. */
  layers: string[]
  /** `new`: chưa vào vườn lần nào, mời mở app. */
  state: 'growing' | 'ripe' | 'empty' | 'new'
  /** Còn chờ tới lúc này mới tưới được; null là tưới được ngay. */
  waterAt: number | null
}

export interface WidgetSnapshot {
  /** App đã thoát thì nút không làm được gì: widget đổi sang mời mở app. */
  running: boolean
  fertilizer: number
  /** Tên hạt sẽ gieo kế tiếp; null là túi trống (gieo thì nhặt được hạt thường). */
  next: string | null
  entries: WidgetEntry[]
}

const HOUR = 3_600_000
/** Tỉ lệ lớn bắt đầu mỗi giai đoạn, khớp `stageOf`. */
const STAGES = [0.1, 0.34, 0.67, 1]

const effects = (name: string, side: 'back' | 'front') => `fx-${name}-${side}`

function entryAt(state: Garden, forecast: Forecast | null, at: number): WidgetEntry {
  const date = new Date(at)
  const period = periodOf(date.getHours())
  // Dự báo theo giờ; không có thì lấy trời hiện tại.
  const hour = forecast?.hours.findLast((h) => new Date(h.time).getTime() <= at)
  const sky: Sky = hour?.sky ?? forecast?.now.sky ?? 'clear'
  const { plant } = state
  const species = plant && speciesById.get(plant.species)
  const stage = plant ? stageOf(plant, at) : 0
  const pot = state.decor.pot
  const rare = species && species.rarity !== 'common' && species.rarity !== 'uncommon' ? `plant-${species.rarity}-${stage}` : null
  const wait = plant ? waterIn(plant, at, waterCut(state)) : 0
  return {
    at,
    sky: `${period}-${sky}`,
    night: period === 'night',
    // Tên hình nào không được xuất (chậu không có hiệu ứng) thì widget tự bỏ qua.
    layers: [
      effects(pot, 'back'), ...(rare ? [effects(rare, 'back')] : []), 'soil',
      ...(species ? [`${species.id}-${stage}`] : []), pot,
      effects(pot, 'front'), ...(rare ? [effects(rare, 'front')] : [])
    ],
    state: !state.started ? 'new' : !plant ? 'empty' : isRipe(plant, at) ? 'ripe' : 'growing',
    waterAt: wait ? at + wait : null
  }
}

export function widgetSnapshot(state: Garden, forecast: Forecast | null, now: number, running: boolean): WidgetSnapshot {
  const { plant } = state
  const moments = [now]
  for (let at = new Date(now).setMinutes(0, 0, 0) + HOUR; at <= now + 24 * HOUR; at += HOUR) moments.push(at)
  if (plant) {
    const start = plant.planted - plant.bonus
    moments.push(...STAGES.map((ratio) => Math.ceil(start + ratio * growMs(plant.species)) + 1))
    const wait = waterIn(plant, now, waterCut(state))
    if (wait) moments.push(now + wait)
  }
  const entries: WidgetEntry[] = []
  let last = ''
  for (const at of moments.filter((at) => at >= now).sort((a, b) => a - b)) {
    const entry = entryAt(state, forecast, at)
    const same = JSON.stringify({ ...entry, at: 0 })
    if (same !== last) entries.push(entry)
    last = same
  }
  const next = speciesById.get(state.bag[nextSeedAt(state)] ?? '')?.name ?? null
  return { running, fertilizer: state.fertilizer, next, entries }
}
