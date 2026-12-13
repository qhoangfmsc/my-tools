import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { z } from 'zod'
import { LAN_PORT, LAN_SETTINGS_KEY, cleanName, type LanHostEvent, type LanMessage, type LanRoom, type LanShareInfo, type LanShareView, type LanStatus } from '../../shared/lan'
import type { ShareKind } from '../../shared/share-cards'
import { SettingsStore } from '../database/settings-store'
import { LanHub } from './hub'
import { clientMac, readNetworks } from './network'
import type { LanShareHandler } from './share'
import { prismaLanStore } from './store'

export { ShareDenied } from './share'
export type {  ShareContext,  } from './share'

interface LanSettings {
  /** The server restarts itself when the app opens, provided it was on last time. */
  enabled: boolean
  port: number
  hostName: string
  /** Secret carried by the invite link; generated on first use. */
  key: string
}

const DEFAULT_SETTINGS: LanSettings = { enabled: false, port: LAN_PORT, hostName: 'Chủ phòng', key: '' }
const schema = z.object({ enabled: z.boolean(), port: z.number().int().min(1024).max(65_000), hostName: z.string().min(1).max(60), key: z.string().max(40) })

/** Networks are re-read this often to notice that the machine changed Wi‑Fi. */
const NETWORK_REFRESH_MS = 15_000

/** The part of the room server that mini apps may use (via `ToolContext.lan`). */
export interface Lan {
  status(): LanStatus
  start(): Promise<LanStatus>
  stop(): Promise<LanStatus>
  say(roomId: string, text: string): Promise<void>
  history(roomId: string): Promise<LanMessage[]>
  /** Deletes the whole conversation of a room, on every device. */
  clearHistory(roomId: string): Promise<void>
  renameRoom(roomId: string, name: string): Promise<void>
  setHostName(name: string): Promise<LanStatus>
  kick(roomId: string, memberId: string): void
  block(memberId: string): Promise<void>
  unblock(memberId: string): Promise<void>
  /** Rooms currently connected and immediately joinable. */
  onlineRooms(): LanRoom[]
  /** Registers how to handle one kind of share (call it at startup so old links keep opening). Returns an unregister function. */
  registerShare(handler: LanShareHandler): () => void
  /** Shares into a connected room and posts an invite card in the chat. Sharing again keeps the old link. */
  shareTo(roomId: string, part: { kind: ShareKind; title: string; key?: string }): Promise<LanShareInfo>
  unshare(shareId: string): Promise<void>
  shares(kind?: string): LanShareView[]
  subscribe(listener: (event: LanHostEvent) => void): () => void
}

export interface LanHost extends Lan {
  /** Loads data, reads networks and turns itself back on if it was on last time. */
  init(): Promise<void>
  dispose(): void
}

export function createLan(): LanHost {
  const settings = new SettingsStore<LanSettings>(LAN_SETTINGS_KEY, schema, DEFAULT_SETTINGS)
  const listeners = new Set<(event: LanHostEvent) => void>()
  const hub = new LanHub({
    store: prismaLanStore(),
    // The web files sit next to the main UI (out/renderer), also when packaged.
    webRoot: join(import.meta.dirname, '../renderer'),
    hostName: () => settings.current.hostName,
    resolveMac: clientMac,
    joinKey: () => settings.current.key,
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
    if (!settings.current.key) await settings.update({ key: randomBytes(9).toString('base64url') })
    await refreshNetworks()
    try {
      await hub.start(settings.current.port)
    } catch {
      // The reason is in status().error so the UI can show it.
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
      // While the server is off there is no need to read networks, so opening the app costs nothing extra.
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
    clearHistory: (roomId) => hub.clearHistory(roomId),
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
