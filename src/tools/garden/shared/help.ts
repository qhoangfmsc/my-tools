/**
 * Tưới hộ qua link chia sẻ: thời gian chờ và nhật ký. Hàm thuần, giờ hiện tại đưa từ ngoài vào.
 * Mỗi thiết bị có thời gian chờ riêng, bằng đúng thời gian chờ của chủ vườn (cùng cây, cùng kỹ năng),
 * và tính theo mọi dấu hiệu nhận ra máy nên thoát vào phòng lại hay xoá dữ liệu trình duyệt đều không đặt lại được.
 */
import type { LanShareChoices } from '../../../core/shared/lan'
import type { DecorKind } from './catalog'
import { waterCooldown, type Plant } from './game'

/** Lần tưới hộ gần nhất của một dấu hiệu thiết bị. */
export interface HelpEntry {
  at: number
  /** Cây đã được tưới (lúc gieo): cây mới thì mọi người được tưới lại từ đầu. */
  planted: number
}

/** Một dòng nhật ký: ai tưới hộ, lúc nào, giúp cây lớn thêm bao nhiêu. */
export interface HelpLog {
  at: number
  name: string
  address: string
  species: string
  gain: number
}

export interface ShareState {
  /** Khoá là dấu hiệu thiết bị (`deviceKeys`). */
  helps: Record<string, HelpEntry>
  log: HelpLog[]
}

export const EMPTY_SHARE: ShareState = { helps: {}, log: [] }
export const LOG_LIMIT = 100
/** Dấu hiệu quá cũ (chủ vườn đã đổi cây từ lâu) thì bỏ cho gọn. */
const KEEP_MS = 7 * 24 * 3_600_000

/** Còn phải chờ bao lâu (ms) để thiết bị có các dấu hiệu `keys` tưới hộ tiếp; 0 là tưới được. */
export function helpWait(state: ShareState, keys: string[], plant: Plant, cut: number, now: number): number {
  const cooldown = waterCooldown(plant, cut)
  const waits = keys.map((key) => {
    const entry = state.helps[key]
    if (!entry || entry.planted !== plant.planted) return 0
    // Chặn trên: chỉnh lùi đồng hồ máy cũng không phải đợi quá một nhịp.
    return Math.min(cooldown, Math.max(0, entry.at + cooldown - now))
  })
  return Math.max(0, ...waits)
}

/** Ghi một lần tưới hộ: đặt lại thời gian chờ cho mọi dấu hiệu của thiết bị và thêm dòng nhật ký. */
export function recordHelp(state: ShareState, keys: string[], who: { name: string; address: string }, plant: Plant, gain: number, now: number): ShareState {
  const helps: Record<string, HelpEntry> = {}
  for (const [key, entry] of Object.entries(state.helps)) if (now - entry.at < KEEP_MS) helps[key] = entry
  for (const key of keys) helps[key] = { at: now, planted: plant.planted }
  return { helps, log: [{ at: now, name: who.name, address: who.address, species: plant.species, gain }, ...state.log].slice(0, LOG_LIMIT) }
}

/** "42 giây", "7 phút", "1 giờ 5 phút": lời nhắn cho khách đang phải chờ. */
export function waitText(ms: number): string {
  const seconds = Math.max(1, Math.ceil(ms / 1000))
  if (seconds < 60) return `${seconds} giây`
  const minutes = Math.ceil(seconds / 60)
  return minutes < 60 ? `${minutes} phút` : minutes % 60 ? `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút` : `${minutes / 60} giờ`
}

/** Dữ liệu hiện cho khách xem vườn (đã tính riêng cho thiết bị đó). */
export interface GardenShareView {
  plant: { species: string; stage: 0 | 1 | 2 | 3 | 4; progress: number; remainingMs: number; ripe: boolean } | null
  /** Chậu đang dùng, để khách thấy đúng hình chậu của chủ vườn. */
  pot: string
  /** Đồ trang trí căn phòng, để khách thấy đúng căn phòng của chủ vườn. */
  decor: Record<DecorKind, string>
  /** Thiết bị này còn phải chờ bao lâu để tưới hộ (ms); 0 là tưới được. */
  waitMs: number
  /** Nhịp tưới đầy đủ (ms), để vẽ vòng đếm ngược. */
  cooldownMs: number
  /** Những lần tưới hộ gần đây, mới nhất trước. */
  recent: { at: number; name: string; gain: number }[]
}

/** Khách chỉ làm được một việc: tưới. */
export type GardenShareAction = { type: 'water' }

/** Thông tin cho cửa sổ "Chia sẻ vườn" của chủ vườn. */
export interface GardenShareInfo extends LanShareChoices {
  log: HelpLog[]
}
