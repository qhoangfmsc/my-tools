import { createHash, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { shareIdOf, cleanName, cleanText, deviceKeys, HOST_ID, isLoopback, LAN_LIMITS, plainAddress, roomCardTitle, type LanHostEvent, type LanMember, type LanMessage, type LanRoom, type LanShareInfo, type LanStatus } from '../../shared/lan'
import { SHARE_CARDS, isShareKind, shareHeadline, shareImage, type ShareKind } from '../../shared/share-cards'
import { ShareDenied, type LanShareHandler, type ShareContext, type StoredShare } from './share'
import type { LanStore, StoredDevice } from './store'

/** One network the host is connected to; each network is one room. */
export interface LanNetwork {
  id: string
  name: string
  /** This machine's address on that network. */
  address: string
}

export interface LanDeps {
  store: LanStore
  /** Folder holding the web build (web.html and assets/). */
  webRoot: string
  hostName: () => string
  /** Secret a new device must present, carried by the invite link and QR code. Without it anyone on the network could join. */
  joinKey?: () => string
  /** Looks up the MAC address of an IP on the network (ARP table); null if unknown. */
  resolveMac?: (ip: string) => Promise<string | null>
  onChange: (event: LanHostEvent) => void
  now?: () => number
  /** Only after being disconnected this long does it count as leaving the room (phones often flicker when switching apps). */
  graceMs?: number
}

interface Member {
  deviceId: string
  name: string
  address: string
  mac: string
  streams: Set<ServerResponse>
  leaving: NodeJS.Timeout | null
}

interface RoomState {
  room: LanRoom
  members: Map<string, Member>
}

class HttpError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(code)
  }
}

const gzipAsync = promisify(gzip)
const MAX_BODY = 16 * 1024
/** Compressible text file types: phones download the web build much faster. */
/** Paths of the mini apps' card images (the server serves them from the web folder). */
const CARD_IMAGES = new Set((Object.keys(SHARE_CARDS) as ShareKind[]).map(shareImage))
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json'])
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8', '.map': 'application/json'
}

/** Public device id: a one-way hash, so knowing it cannot be used to impersonate the device. */
const publicId = (deviceId: string): string => createHash('sha256').update(deviceId).digest('hex').slice(0, 8)

const deviceId = (raw: unknown): string => {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(raw)) throw new HttpError(400, 'bad-device')
  return raw
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  // application/json is required: a foreign web page cannot send this type to another machine without going through a CORS check.
  if (!String(req.headers['content-type'] ?? '').startsWith('application/json')) throw new HttpError(415, 'bad-type')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > MAX_BODY) throw new HttpError(413, 'too-large')
    chunks.push(chunk)
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>
  } catch {
    // fall through to the error below
  }
  throw new HttpError(400, 'bad-json')
}

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * A browser is only served when it asked for this machine by address or a local name. A web page that points its own domain
 * name here (DNS rebinding) to read a room is refused.
 */
const localHost = (header: string): boolean => /^(\d{1,3}(\.\d{1,3}){3}|localhost|\[::1\]|[a-z0-9-]+(\.local)?)(:\d+)?$/i.test(header)

const hostOf = (origin: string): string | null => {
  try {
    return new URL(origin).host
  } catch {
    return null
  }
}

/** Internal room server: multi-device chat over SSE (no library needed), one room per network. */
export class LanHub {
  private server: Server | null = null
  private port: number | null = null
  private error: string | null = null
  private networks: LanNetwork[] = []
  private readonly rooms = new Map<string, RoomState>()
  private readonly devices = new Map<string, StoredDevice>()
  private readonly sent = new Map<string, number[]>()
  private heartbeat: NodeJS.Timeout | null = null
  private posted = 0
  private readonly zipped = new Map<string, Buffer>()
  private readonly handlers = new Map<string, LanShareHandler>()
  private readonly shares = new Map<string, StoredShare>()

  constructor(private readonly deps: LanDeps) {}

  private now = () => (this.deps.now ?? Date.now)()

  /** Loads saved rooms and devices. */
  async load(): Promise<void> {
    for (const room of await this.deps.store.rooms()) this.rooms.set(room.id, { room, members: new Map() })
    for (const device of await this.deps.store.devices()) this.devices.set(device.id, device)
    for (const share of await this.deps.store.shares()) this.shares.set(share.id, share)
  }

  get running(): boolean {
    return this.server !== null
  }

  /** Opens the server; if the port is busy, tries the next one. Returns the port in use. */
  async start(port: number): Promise<number> {
    if (this.server && this.port !== null) return this.port
    this.error = null
    for (let candidate = port; candidate < port + 10; candidate++) {
      const server = createServer((req, res) => void this.handle(req, res))
      const opened = await new Promise<boolean>((resolve, reject) => {
        server.once('error', (error: NodeJS.ErrnoException) => (error.code === 'EADDRINUSE' ? resolve(false) : reject(error)))
        server.listen(candidate, '0.0.0.0', () => resolve(true))
      }).catch((error: Error) => {
        this.error = error.message
        return null
      })
      if (opened === null) break
      if (!opened) continue
      server.removeAllListeners('error')
      server.on('error', (e: Error) => {
        this.error = e.message
        this.changed()
      })
      this.server = server
      this.port = candidate
      this.heartbeat = setInterval(() => this.ping(), 20_000)
      this.heartbeat.unref()
      this.changed()
      return candidate
    }
    this.error ??= 'Không mở được cổng nào, có thể bị chặn bởi tường lửa'
    this.changed()
    throw new Error(this.error)
  }

  stop(): void {
    if (this.heartbeat) clearInterval(this.heartbeat)
    this.heartbeat = null
    for (const { members } of this.rooms.values()) {
      for (const member of members.values()) {
        if (member.leaving) clearTimeout(member.leaving)
        member.streams.forEach((res) => res.end())
      }
      members.clear()
    }
    this.server?.closeAllConnections()
    this.server?.close()
    this.server = null
    this.port = null
    this.changed()
  }

  /** Updates the connected networks. A new network gets a new room. */
  async setNetworks(networks: LanNetwork[]): Promise<void> {
    this.networks = networks
    for (const network of networks) {
      if (this.rooms.has(network.id)) continue
      const room = { id: network.id, name: network.name }
      this.rooms.set(room.id, { room, members: new Map() })
      await this.deps.store.saveRoom(room)
    }
    this.changed()
  }

  /** Rooms that can currently be joined (network connected and server running). */
  onlineRooms(): LanRoom[] {
    // Wi‑Fi and a cable on the same router are the same room.
    return this.running ? [...new Set(this.networks.map((n) => n.id))].flatMap((id) => this.rooms.get(id)?.room ?? []) : []
  }

  status(): LanStatus {
    const rooms = [...this.rooms.values()].map(({ room, members }) => {
      const network = this.running ? this.networks.find((n) => n.id === room.id) : undefined
      return {
        ...room,
        online: !!network,
        url: network && this.port !== null ? `http://${network.address}:${this.port}/${this.keyQuery()}` : null,
        members: [...members.values()].map((m) => ({ id: publicId(m.deviceId), name: m.name, host: false, address: m.address, mac: m.mac }))
      }
    }).sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, 'vi'))
    const blocked = [...this.devices.values()].filter((d) => d.blocked).map((d) => ({ id: publicId(d.id), name: d.name, address: d.address, mac: d.mac }))
    return { running: this.running, port: this.port, error: this.error, hostName: this.deps.hostName(), rooms, blocked, shares: this.shareList() }
  }

  private keyQuery(): string {
    const key = this.deps.joinKey?.()
    return key ? `?k=${key}` : ''
  }

  history(roomId: string): Promise<LanMessage[]> {
    return this.deps.store.messages(roomId, null, LAN_LIMITS.history)
  }

  /** Wipes a room's whole conversation, for everyone connected too. */
  async clearHistory(roomId: string): Promise<void> {
    const state = this.rooms.get(roomId)
    if (!state) return
    await this.deps.store.clear(roomId)
    this.broadcast(state, 'cleared', {})
    this.deps.onChange({ type: 'cleared', roomId })
  }

  /** The host posts into the room (no need to open the web page). */
  async say(roomId: string, rawText: string): Promise<void> {
    const state = this.rooms.get(roomId)
    const text = cleanText(rawText)
    if (!state || !text) return
    await this.post(state, { from: HOST_ID, name: this.deps.hostName(), host: true, text })
  }

  async renameRoom(roomId: string, rawName: string): Promise<void> {
    const state = this.rooms.get(roomId)
    const name = cleanName(rawName)
    if (!state || !name) return
    state.room = { ...state.room, name }
    await this.deps.store.saveRoom(state.room)
    this.broadcast(state, 'room', state.room)
    this.changed()
  }

  /** When the host's name changes, tell every room. */
  hostRenamed(): void {
    for (const state of this.rooms.values()) this.broadcast(state, 'members', this.membersOf(state))
    this.changed()
  }

  /** Kicks a device out of the room (it can rejoin). */
  kick(roomId: string, memberId: string): void {
    const state = this.rooms.get(roomId)
    const member = [...(state?.members.values() ?? [])].find((m) => publicId(m.deviceId) === memberId)
    if (!state || !member) return
    this.remove(state, member, true)
  }

  /** Blocks a device outright (in every room) until unblocked. Same MAC address is blocked too, so changing the browser id does not help. */
  async block(memberId: string): Promise<void> {
    const device = [...this.devices.values()].find((d) => publicId(d.id) === memberId)
    if (!device) return
    device.blocked = true
    await this.deps.store.saveDevice(device)
    for (const state of this.rooms.values()) {
      for (const member of [...state.members.values()]) if (this.isBlocked(this.devices.get(member.deviceId))) this.remove(state, member, true)
    }
    this.changed()
  }

  async unblock(memberId: string): Promise<void> {
    const device = [...this.devices.values()].find((d) => publicId(d.id) === memberId)
    if (!device) return
    // The same machine may have several blocked browser ids: unblock the whole group.
    for (const other of this.devices.values()) {
      if (other.blocked && (other.id === device.id || (device.mac && other.mac === device.mac))) {
        other.blocked = false
        await this.deps.store.saveDevice(other)
      }
    }
    this.changed()
  }

  /** A device that is blocked, or shares a MAC address with a blocked device. */
  private isBlocked(device: StoredDevice | undefined): boolean {
    if (!device) return false
    if (device.blocked) return true
    return !!device.mac && [...this.devices.values()].some((d) => d.blocked && d.mac === device.mac)
  }

  /** A mini app registers how to handle one kind of share. Returns an unregister function. */
  registerShare(handler: LanShareHandler): () => void {
    if (!isShareKind(handler.kind)) throw new Error(`Chưa có thiệp cho loại chia sẻ "${String(handler.kind)}" (thêm vào core/shared/share-cards.ts)`)
    this.handlers.set(handler.kind, handler)
    return () => {
      if (this.handlers.get(handler.kind) === handler) this.handlers.delete(handler.kind)
    }
  }

  /** Items currently shared (filtered by kind if needed), with the room name. */
  shareList(kind?: string): (LanShareInfo & { key: string; roomId: string; roomName: string; createdAt: number })[] {
    return [...this.shares.values()]
      .filter((s) => (!kind || s.kind === kind) && this.rooms.has(s.roomId))
      .map((s) => ({ id: s.id, kind: s.kind, title: s.title, key: s.key, roomId: s.roomId, roomName: this.rooms.get(s.roomId)!.room.name, createdAt: s.createdAt }))
      .sort((a, b) => b.createdAt - a.createdAt)
  }

  /**
   * Shares an item into a room: each (room, kind, key) has only one item, sharing again reuses the old link.
   * Every call posts an invite card into the chat so everyone in the room can open it (sending again posts it again, same link).
   */
  async shareTo(roomId: string, part: { kind: ShareKind; title: string; key?: string }): Promise<LanShareInfo> {
    const state = this.rooms.get(roomId)
    if (!state) throw new Error('Không có phòng này')
    if (!isShareKind(part.kind) || !this.handlers.has(part.kind)) throw new Error('Mini app này chưa sẵn sàng để chia sẻ')
    const title = shareHeadline(part.kind, part.title)
    const before = [...this.shares.values()].find((s) => s.roomId === roomId && s.kind === part.kind && s.key === (part.key ?? ''))
    const share: StoredShare = { id: before?.id ?? randomBytes(9).toString('base64url'), roomId, kind: part.kind, key: part.key ?? '', title, createdAt: before?.createdAt ?? this.now() }
    this.shares.set(share.id, share)
    await this.deps.store.saveShare(share)
    const info = { id: share.id, kind: share.kind, title: share.title }
    await this.post(state, { from: HOST_ID, name: this.deps.hostName(), host: true, text: share.title, share: info })
    this.changed()
    return info
  }

  /** Stops sharing: the old link no longer opens. */
  async unshare(shareId: string): Promise<void> {
    if (!this.shares.delete(shareId)) return
    await this.deps.store.deleteShare(shareId)
    this.changed()
  }

  // ---- internals ----

  private changed(): void {
    this.deps.onChange({ type: 'status', status: this.status() })
  }

  private membersOf(state: RoomState): LanMember[] {
    const guests = [...state.members.values()].map((m) => ({ id: publicId(m.deviceId), name: m.name, host: false }))
    return [{ id: HOST_ID, name: this.deps.hostName(), host: true }, ...guests]
  }

  private broadcast(state: RoomState, event: string, data: unknown, id?: number): void {
    const frame = `event: ${event}\n${id === undefined ? '' : `id: ${id}\n`}data: ${JSON.stringify(data)}\n\n`
    for (const member of state.members.values()) for (const res of member.streams) this.write(res, frame)
  }

  private write(res: ServerResponse, frame: string): void {
    try {
      res.write(frame)
    } catch {
      // The connection is already gone: the close event will clean up.
    }
  }

  /** Keeps chat connections from being cut by routers or iOS for being silent too long. */
  private ping(): void {
    for (const { members } of this.rooms.values()) for (const member of members.values()) for (const res of member.streams) this.write(res, ': ping\n\n')
  }

  private remove(state: RoomState, member: Member, kicked: boolean): void {
    if (member.leaving) clearTimeout(member.leaving)
    if (kicked) member.streams.forEach((res) => this.write(res, `event: kicked\ndata: {}\n\n`))
    member.streams.forEach((res) => res.end())
    state.members.delete(member.deviceId)
    this.broadcast(state, 'members', this.membersOf(state))
    this.changed()
  }

  private async post(state: RoomState, part: Pick<LanMessage, 'from' | 'name' | 'host' | 'text' | 'share'>): Promise<LanMessage> {
    const saved = await this.deps.store.addMessage({ roomId: state.room.id, at: this.now(), ...part })
    this.broadcast(state, 'message', saved, saved.id)
    this.deps.onChange({ type: 'message', message: saved })
    if (++this.posted % 25 === 0) void this.deps.store.prune(state.room.id, LAN_LIMITS.history)
    return saved
  }

  private roomOf(req: IncomingMessage): RoomState | null {
    const local = plainAddress(req.socket.localAddress ?? '')
    // When the server opens its own page (localhost) it joins the primary network's room.
    const network = isLoopback(local) ? this.networks[0] : this.networks.find((n) => n.address === local)
    return network ? this.rooms.get(network.id) ?? null : null
  }

  private known(raw: unknown): StoredDevice {
    const device = this.devices.get(deviceId(raw))
    if (!device) throw new HttpError(401, 'unknown')
    if (this.isBlocked(device)) throw new HttpError(403, 'blocked')
    return device
  }

  private async saveDevice(device: StoredDevice): Promise<void> {
    this.devices.set(device.id, device)
    await this.deps.store.saveDevice(device)
  }

  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const url = new URL(req.url ?? '/', 'http://local')
      if (!localHost(req.headers.host ?? '')) throw new HttpError(403, 'host')
      if (url.pathname.startsWith('/api/')) await this.api(req, res, url)
      else await this.serve(req, url.pathname, res)
    } catch (error) {
      if (res.headersSent) return void res.end()
      const known = error instanceof HttpError
      json(res, known ? error.status : 500, { error: known ? error.code : 'server' })
    }
  }

  private async api(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
    const origin = req.headers.origin
    if (origin && hostOf(origin) !== req.headers.host) throw new HttpError(403, 'origin')
    const state = this.roomOf(req)
    if (!state) throw new HttpError(404, 'no-room')

    // Asks "does this item still exist" before joining a room: if the link was stopped, show the lost page right away without asking for a name.
    const exists = url.pathname.match(/^\/api\/share\/([A-Za-z0-9_-]{6,40})\/exists$/)
    if (exists) {
      const share = this.shares.get(exists[1]!)
      if (!share || share.roomId !== state.room.id) throw new HttpError(404, 'no-share')
      return json(res, 200, { ok: true })
    }
    const shared = url.pathname.match(/^\/api\/share\/([A-Za-z0-9_-]{6,40})(?:\/(act)|\/file\/([A-Za-z0-9-]{8,64}))?$/)
    if (shared) return this.shareApi(req, res, url, state, shared[1]!, !!shared[2], shared[3])

    switch (`${req.method} ${url.pathname}`) {
      case 'GET /api/info':
        return json(res, 200, { room: state.room, hostName: this.deps.hostName() })

      case 'POST /api/join': {
        const body = await readJson(req)
        const id = deviceId(body.device)
        const before = this.devices.get(id)
        // A device that joined before stays welcome; a new one needs the invite.
        if (!before && this.deps.joinKey && body.key !== this.deps.joinKey()) throw new HttpError(401, 'need-key')
        const address = plainAddress(req.socket.remoteAddress ?? '')
        const now = this.now()
        const device: StoredDevice = { id, name: cleanName(body.name, before?.name ?? 'Khách'), address, mac: before?.mac ?? '', blocked: before?.blocked ?? false, firstSeen: before?.firstSeen ?? now, lastSeen: now }
        // MAC is re-read on every join: a phone may have changed its private Wi‑Fi address.
        device.mac = (await this.deps.resolveMac?.(address)) ?? device.mac
        this.devices.set(id, device)
        if (this.isBlocked(device)) throw new HttpError(403, 'blocked')
        await this.deps.store.saveDevice(device)
        return json(res, 200, { room: state.room, me: { id: publicId(id), name: device.name } })
      }

      case 'GET /api/stream':
        return this.stream(req, res, state, this.known(url.searchParams.get('device')))

      case 'POST /api/say': {
        const body = await readJson(req)
        const device = this.known(body.device)
        if (!state.members.has(device.id)) throw new HttpError(409, 'not-in-room')
        const text = cleanText(body.text)
        if (!text) throw new HttpError(400, 'empty')
        const now = this.now()
        const recent = (this.sent.get(device.id) ?? []).filter((t) => now - t < LAN_LIMITS.burstMs)
        if (recent.length >= LAN_LIMITS.burst) throw new HttpError(429, 'too-fast')
        this.sent.set(device.id, [...recent, now])
        await this.post(state, { from: publicId(device.id), name: device.name, host: false, text })
        res.writeHead(204).end()
        return
      }

      case 'POST /api/rename': {
        const body = await readJson(req)
        const device = this.known(body.device)
        device.name = cleanName(body.name, device.name)
        await this.saveDevice(device)
        const member = state.members.get(device.id)
        if (member) member.name = device.name
        this.broadcast(state, 'members', this.membersOf(state))
        this.changed()
        return json(res, 200, { me: { id: publicId(device.id), name: device.name } })
      }

      default:
        throw new HttpError(404, 'not-found')
    }
  }

  /** A guest views (GET) or acts (POST /act) on a shared item; the real work is done by the mini app's handler. */
  private async shareApi(req: IncomingMessage, res: ServerResponse, url: URL, state: RoomState, id: string, act: boolean, fileId?: string): Promise<void> {
    const share = this.shares.get(id)
    // An item from another room (another network) is treated as nonexistent.
    if (!share || share.roomId !== state.room.id) throw new HttpError(404, 'no-share')
    const handler = this.handlers.get(share.kind)
    if (!handler) throw new HttpError(503, 'unavailable')
    if (act !== (req.method === 'POST') || (!act && req.method !== 'GET')) throw new HttpError(405, 'method')
    const body = act ? await readJson(req) : {}
    const device = this.known(act ? body.device : url.searchParams.get('device'))
    const context: ShareContext = {
      shareId: id,
      key: share.key,
      roomId: state.room.id,
      now: this.now(),
      device: { id: publicId(device.id), name: device.name, address: device.address, keys: deviceKeys(device) }
    }
    if (fileId) {
      const bytes = await handler.file?.(context, fileId).catch(() => null)
      if (!bytes) throw new HttpError(404, 'no-file')
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': bytes.byteLength, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' })
      res.end(bytes)
      return
    }
    const info = { id, kind: share.kind, title: share.title }
    try {
      const view = act ? await handler.act(context, body.action) : await handler.view(context)
      json(res, 200, { share: info, view })
    } catch (error) {
      if (error instanceof ShareDenied) return json(res, 409, { error: 'denied', message: error.message })
      throw error
    }
  }

  private async stream(req: IncomingMessage, res: ServerResponse, state: RoomState, device: StoredDevice): Promise<void> {
    req.socket.setTimeout(0)
    req.socket.setNoDelay(true)
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' })

    let member = state.members.get(device.id)
    if (!member) {
      member = { deviceId: device.id, name: device.name, address: plainAddress(req.socket.remoteAddress ?? ''), mac: device.mac, streams: new Set(), leaving: null }
      state.members.set(device.id, member)
    }
    if (member.leaving) clearTimeout(member.leaving)
    member.leaving = null
    member.name = device.name
    member.streams.add(res)
    const joined = member

    res.on('close', () => {
      joined.streams.delete(res)
      if (joined.streams.size > 0 || state.members.get(device.id) !== joined) return
      joined.leaving = setTimeout(() => {
        if (joined.streams.size === 0 && state.members.get(device.id) === joined) this.remove(state, joined, false)
      }, this.deps.graceMs ?? 6000)
    })

    // A phone reconnecting after the screen was locked sends the last message id it received, so only the missing part is replayed.
    const last = Number(req.headers['last-event-id'])
    const messages = await this.deps.store.messages(state.room.id, Number.isFinite(last) && last > 0 ? last : null, LAN_LIMITS.replay)
    this.write(res, `retry: 3000\n\nevent: hello\ndata: ${JSON.stringify({ room: state.room, me: { id: publicId(device.id), name: device.name }, members: this.membersOf(state), messages })}\n\n`)
    this.broadcast(state, 'members', this.membersOf(state))
    this.changed()
  }

  private async serve(req: IncomingMessage, pathname: string, res: ServerResponse): Promise<void> {
    let path: string
    try {
      path = decodeURIComponent(pathname)
    } catch {
      throw new HttpError(400, 'bad-path')
    }
    // The web page runs at several addresses (/, /s/<id>…) so only the part from "assets/" onward is used.
    const at = path.lastIndexOf('/assets/')
    const file = at >= 0 ? path.slice(at + 1) : CARD_IMAGES.has(path) ? path.slice(1) : 'web.html'
    const root = normalize(this.deps.webRoot)
    const full = normalize(join(root, file))
    if (!full.startsWith(root + sep)) throw new HttpError(403, 'forbidden')
    let body: Buffer
    try {
      body = await readFile(full)
    } catch {
      if (at >= 0 || file !== 'web.html') throw new HttpError(404, 'not-found')
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
      return void res.end('Chưa có bản web của Our World. Hãy chạy "npm run build" rồi mở lại app.')
    }
    // Invite card: fills the room name and address into the og: tags so pasting the link in a chat shows a card.
    if (file === 'web.html') body = Buffer.from(this.withCard(body.toString('utf8'), req, path))
    const type = extname(full)
    const headers: Record<string, string> = {
      'Content-Type': MIME[type] ?? 'application/octet-stream',
      'Cache-Control': at >= 0 ? 'public, max-age=31536000, immutable' : file === 'web.html' ? 'no-cache' : 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      // The page's address carries the invite key: it must not be passed on to another site, nor shown inside one.
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY'
    }
    if (COMPRESSIBLE.has(type) && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
      const key = `${full}:${body.length}`
      let packed = this.zipped.get(key)
      if (!packed) this.zipped.set(key, (packed = await gzipAsync(body)))
      body = packed
      headers['Content-Encoding'] = 'gzip'
      headers.Vary = 'Accept-Encoding'
    }
    // Unknown addresses still get the web page (to show the cute "lost" page) but with a 404 code so browsers and search engines know.
    const known = path === '/' || shareIdOf(path) !== null
    res.writeHead(file === 'web.html' && !known ? 404 : 200, headers)
    res.end(body)
  }

  /** Replaces the `__OG_…__` placeholders in web.html: a shared item's link uses that mini app's card, everything else uses the room card. */
  private withCard(html: string, req: IncomingMessage, path: string): string {
    const origin = `http://${req.headers.host ?? 'localhost'}`
    const state = this.roomOf(req)
    const shareId = shareIdOf(path)
    const share = shareId ? this.shares.get(shareId) : undefined
    const kind: ShareKind = share && state && share.roomId === state.room.id && isShareKind(share.kind) ? share.kind : 'room'
    const title = kind !== 'room' && share ? share.title : state ? roomCardTitle(state.room.name) : 'Our World'
    return html
      .replaceAll('__OG_URL__', escapeHtml(`${origin}${req.url ?? '/'}`))
      .replaceAll('__OG_IMAGE__', escapeHtml(`${origin}${shareImage(kind)}`))
      .replaceAll('__OG_TITLE__', escapeHtml(title))
      .replaceAll('__OG_DESCRIPTION__', escapeHtml(SHARE_CARDS[kind].description))
  }
}
