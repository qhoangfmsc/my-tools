import type { LanMessage, LanRoom, LanShareInfo } from '../../shared/lan'
import { db } from '../database/client'
import type { StoredShare } from './share'

export interface StoredDevice {
  /** Mã bí mật của thiết bị (trình duyệt tự sinh). */
  id: string
  name: string
  address: string
  /** Địa chỉ MAC (viết liền, chữ thường), rỗng nếu chưa đọc được. */
  mac: string
  blocked: boolean
  firstSeen: number
  lastSeen: number
}

/** Chỗ máy chủ cất phòng, tin nhắn và thiết bị; tách ra để test không cần cơ sở dữ liệu. */
export interface LanStore {
  rooms(): Promise<LanRoom[]>
  saveRoom(room: LanRoom): Promise<void>
  messages(roomId: string, after: number | null, limit: number): Promise<LanMessage[]>
  addMessage(message: Omit<LanMessage, 'id'>): Promise<LanMessage>
  /** Chỉ giữ `keep` tin mới nhất của phòng. */
  prune(roomId: string, keep: number): Promise<void>
  devices(): Promise<StoredDevice[]>
  saveDevice(device: StoredDevice): Promise<void>
  shares(): Promise<StoredShare[]>
  saveShare(share: StoredShare): Promise<void>
  deleteShare(id: string): Promise<void>
}

type MessageRow = { id: number; roomId: string; senderId: string; name: string; host: boolean; text: string; share: string; createdAt: Date }

/** Thẻ chia sẻ lưu dạng JSON; hỏng thì coi như tin thường. */
function parseShare(raw: string): LanShareInfo | undefined {
  try {
    const value = raw ? (JSON.parse(raw) as Partial<LanShareInfo>) : null
    return value && typeof value.id === 'string' && typeof value.kind === 'string' && typeof value.title === 'string' ? { id: value.id, kind: value.kind, title: value.title } : undefined
  } catch {
    return undefined
  }
}

const toMessage = (row: MessageRow): LanMessage => {
  const share = parseShare(row.share)
  return { id: row.id, roomId: row.roomId, from: row.senderId, name: row.name, host: row.host, text: row.text, at: row.createdAt.getTime(), ...(share ? { share } : {}) }
}

export function prismaLanStore(): LanStore {
  return {
    async rooms() {
      return (await db().ketRoom.findMany({ orderBy: { createdAt: 'asc' } })).map(({ id, name }) => ({ id, name }))
    },
    async saveRoom({ id, name }) {
      await db().ketRoom.upsert({ where: { id }, create: { id, name }, update: { name, lastSeenAt: new Date() } })
    },
    async messages(roomId, after, limit) {
      // Có mốc thì lấy các tin sau đó; không thì lấy `limit` tin mới nhất.
      if (after === null) return (await db().ketMessage.findMany({ where: { roomId }, orderBy: { id: 'desc' }, take: limit })).reverse().map(toMessage)
      return (await db().ketMessage.findMany({ where: { roomId, id: { gt: after } }, orderBy: { id: 'asc' }, take: limit })).map(toMessage)
    },
    async addMessage(message) {
      const row = await db().ketMessage.create({ data: { roomId: message.roomId, senderId: message.from, name: message.name, host: message.host, text: message.text, share: message.share ? JSON.stringify(message.share) : '', createdAt: new Date(message.at) } })
      return toMessage(row)
    },
    async prune(roomId, keep) {
      const edge = await db().ketMessage.findFirst({ where: { roomId }, orderBy: { id: 'desc' }, skip: keep, select: { id: true } })
      if (edge) await db().ketMessage.deleteMany({ where: { roomId, id: { lte: edge.id } } })
    },
    async devices() {
      return (await db().ketDevice.findMany()).map((d) => ({ id: d.id, name: d.name, address: d.address, mac: d.mac, blocked: d.blocked, firstSeen: d.firstSeenAt.getTime(), lastSeen: d.lastSeenAt.getTime() }))
    },
    async saveDevice(device) {
      const data = { name: device.name, address: device.address, mac: device.mac, blocked: device.blocked, lastSeenAt: new Date(device.lastSeen) }
      await db().ketDevice.upsert({ where: { id: device.id }, create: { id: device.id, firstSeenAt: new Date(device.firstSeen), ...data }, update: data })
    },
    async shares() {
      return (await db().ketShare.findMany()).map((r) => ({ id: r.id, roomId: r.roomId, kind: r.kind, key: r.key, title: r.title, createdAt: r.createdAt.getTime() }))
    },
    async saveShare(share) {
      const data = { roomId: share.roomId, kind: share.kind, key: share.key, title: share.title }
      await db().ketShare.upsert({ where: { id: share.id }, create: { id: share.id, createdAt: new Date(share.createdAt), ...data }, update: data })
    },
    async deleteShare(id) {
      await db().ketShare.deleteMany({ where: { id } })
    }
  }
}
