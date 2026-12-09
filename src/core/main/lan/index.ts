import { join } from 'node:path'
import { z } from 'zod'
import { LAN_PORT, LAN_SETTINGS_KEY, cleanName, type LanHostEvent, type LanMessage, type LanRoom, type LanShareInfo, type LanShareView, type LanStatus } from '../../shared/lan'
import { SettingsStore } from '../database/settings-store'
import { LanHub } from './hub'
import { clientMac, readNetworks } from './network'
import type { LanShareHandler } from './share'
import { prismaLanStore } from './store'

export { ShareDenied } from './share'
export type { LanShareHandler, ShareContext, ShareDevice } from './share'

export interface LanSettings {
  /** Máy chủ tự chạy lại khi mở app, miễn là lần trước đang bật. */
  enabled: boolean
  port: number
  hostName: string
}

const DEFAULT_SETTINGS: LanSettings = { enabled: false, port: LAN_PORT, hostName: 'Chủ phòng' }
const schema = z.object({ enabled: z.boolean(), port: z.number().int().min(1024).max(65_000), hostName: z.string().min(1).max(60) })

/** Các mạng được đọc lại chừng này một lần để biết máy đã đổi Wi‑Fi. */
const NETWORK_REFRESH_MS = 15_000

/** Phần của máy chủ phòng mà mini app được dùng (qua `ToolContext.lan`). */
export interface Lan {
  status(): LanStatus
  start(): Promise<LanStatus>
  stop(): Promise<LanStatus>
  say(roomId: string, text: string): Promise<void>
  history(roomId: string): Promise<LanMessage[]>
  renameRoom(roomId: string, name: string): Promise<void>
  setHostName(name: string): Promise<LanStatus>
  kick(roomId: string, memberId: string): void
  block(memberId: string): Promise<void>
  unblock(memberId: string): Promise<void>
  /** Các phòng đang kết nối, vào được ngay. */
  onlineRooms(): LanRoom[]
  /** Đăng ký cách xử lý một loại chia sẻ (gọi lúc khởi động, để link cũ còn mở được). Trả về hàm huỷ. */
  registerShare(handler: LanShareHandler): () => void
  /** Chia sẻ vào một phòng đang kết nối và đăng thẻ mời vào chat. Chia sẻ lại thì giữ link cũ. */
  shareTo(roomId: string, part: { kind: string; title: string; key?: string }): Promise<LanShareInfo>
  unshare(shareId: string): Promise<void>
  shares(kind?: string): LanShareView[]
  subscribe(listener: (event: LanHostEvent) => void): () => void
}

export interface LanHost extends Lan {
  /** Nạp dữ liệu, đọc mạng và tự bật lại nếu lần trước đang bật. */
  init(): Promise<void>
  dispose(): void
}

export function createLan(): LanHost {
  const settings = new SettingsStore<LanSettings>(LAN_SETTINGS_KEY, schema, DEFAULT_SETTINGS)
  const listeners = new Set<(event: LanHostEvent) => void>()
  const hub = new LanHub({
    store: prismaLanStore(),
    // Tệp web nằm cạnh giao diện chính (out/renderer), cả khi đã đóng gói.
    webRoot: join(import.meta.dirname, '../renderer'),
    hostName: () => settings.current.hostName,
    resolveMac: clientMac,
    onChange: (event) => listeners.forEach((listener) => listener(event))
  })
  let timer: NodeJS.Timeout | null = null
  let lastNetworks = ''

  const refreshNetworks = async () => {
    const networks = await readNetworks()
    const key = JSON.stringify(networks)
    if (key === lastNetworks) return
    lastNetworks = key
    await hub.setNetworks(networks)
  }

  const start = async () => {
    await refreshNetworks()
    try {
      await hub.start(settings.current.port)
    } catch {
      // Lý do nằm trong status().error để giao diện hiện ra.
    }
    if (!timer) {
      timer = setInterval(() => void refreshNetworks().catch(() => {}), NETWORK_REFRESH_MS)
      timer.unref()
    }
    if (hub.running) await settings.update({ enabled: true })
    return hub.status()
  }

  return {
    async init() {
      await Promise.all([settings.load(), hub.load()])
      // Chưa bật máy chủ thì chưa cần đọc mạng, nên mở app không tốn thêm gì.
      if (settings.current.enabled) await start()
    },
    status: () => hub.status(),
    start,
    async stop() {
      if (timer) clearInterval(timer)
      timer = null
      hub.stop()
      await settings.update({ enabled: false })
      return hub.status()
    },
    say: (roomId, text) => hub.say(roomId, text),
    history: (roomId) => hub.history(roomId),
    renameRoom: (roomId, name) => hub.renameRoom(roomId, name),
    async setHostName(name) {
      await settings.update({ hostName: cleanName(name, DEFAULT_SETTINGS.hostName) })
      hub.hostRenamed()
      return hub.status()
    },
    kick: (roomId, memberId) => hub.kick(roomId, memberId),
    block: (memberId) => hub.block(memberId),
    unblock: (memberId) => hub.unblock(memberId),
    onlineRooms: () => hub.onlineRooms(),
    registerShare: (handler) => hub.registerShare(handler),
    shareTo: (roomId, part) => hub.shareTo(roomId, part),
    unshare: (shareId) => hub.unshare(shareId),
    shares: (kind) => hub.shareList(kind),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose() {
      if (timer) clearInterval(timer)
      hub.stop()
    }
  }
}
