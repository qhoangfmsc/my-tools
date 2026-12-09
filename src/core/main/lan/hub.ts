import { createHash, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { shareIdOf, cleanName, cleanText, deviceKeys, HOST_ID, isLoopback, LAN_CARD, LAN_LIMITS, plainAddress, type LanHostEvent, type LanMember, type LanMessage, type LanRoom, type LanShareInfo, type LanStatus } from '../../shared/lan'
import { ShareDenied, type LanShareHandler, type ShareContext, type StoredShare } from './share'
import type { LanStore, StoredDevice } from './store'

/** Một mạng host đang kết nối; mỗi mạng là một phòng. */
export interface LanNetwork {
  id: string
  name: string
  /** Địa chỉ của máy này trong mạng đó. */
  address: string
}

export interface LanDeps {
  store: LanStore
  /** Thư mục chứa bản web (web.html và assets/). */
  webRoot: string
  hostName: () => string
  /** Hỏi địa chỉ MAC của một địa chỉ IP trong mạng (bảng ARP); không biết thì null. */
  resolveMac?: (ip: string) => Promise<string | null>
  onChange: (event: LanHostEvent) => void
  now?: () => number
  /** Mất kết nối chừng này thì mới tính là rời phòng (điện thoại hay chập chờn khi chuyển app). */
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
/** Loại tệp chữ nén được: điện thoại tải bản web nhanh hơn nhiều. */
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json'])
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8', '.map': 'application/json'
}

/** Mã công khai của thiết bị: băm một chiều, nên biết mã này cũng không mạo danh được. */
export const publicId = (deviceId: string): string => createHash('sha256').update(deviceId).digest('hex').slice(0, 8)

const deviceId = (raw: unknown): string => {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(raw)) throw new HttpError(400, 'bad-device')
  return raw
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  // Bắt buộc application/json: trang web lạ không gửi được kiểu này sang máy khác mà không qua kiểm tra CORS.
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
    // rơi xuống lỗi bên dưới
  }
  throw new HttpError(400, 'bad-json')
}

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const hostOf = (origin: string): string | null => {
  try {
    return new URL(origin).host
  } catch {
    return null
  }
}

/** Máy chủ phòng nội bộ: chat nhiều thiết bị qua SSE (không cần thư viện), mỗi mạng một phòng. */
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

  /** Nạp phòng và thiết bị đã lưu. */
  async load(): Promise<void> {
    for (const room of await this.deps.store.rooms()) this.rooms.set(room.id, { room, members: new Map() })
    for (const device of await this.deps.store.devices()) this.devices.set(device.id, device)
    for (const share of await this.deps.store.shares()) this.shares.set(share.id, share)
  }

  get running(): boolean {
    return this.server !== null
  }

  /** Mở máy chủ; cổng bận thì thử cổng kế tiếp. Trả về cổng đang dùng. */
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

  /** Cập nhật các mạng đang kết nối. Mạng mới thì có thêm một phòng. */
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

  /** Các phòng đang vào được (mạng đang kết nối và máy chủ đang chạy). */
  onlineRooms(): LanRoom[] {
    // Wi‑Fi và dây cắm cùng một router là cùng một phòng.
    return this.running ? [...new Set(this.networks.map((n) => n.id))].flatMap((id) => this.rooms.get(id)?.room ?? []) : []
  }

  status(): LanStatus {
    const rooms = [...this.rooms.values()].map(({ room, members }) => {
      const network = this.running ? this.networks.find((n) => n.id === room.id) : undefined
      return {
        ...room,
        online: !!network,
        url: network && this.port !== null ? `http://${network.address}:${this.port}/` : null,
        members: [...members.values()].map((m) => ({ id: publicId(m.deviceId), name: m.name, host: false, address: m.address, mac: m.mac }))
      }
    }).sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, 'vi'))
    const blocked = [...this.devices.values()].filter((d) => d.blocked).map((d) => ({ id: publicId(d.id), name: d.name, address: d.address, mac: d.mac }))
    return { running: this.running, port: this.port, error: this.error, hostName: this.deps.hostName(), rooms, blocked, shares: this.shareList() }
  }

  history(roomId: string): Promise<LanMessage[]> {
    return this.deps.store.messages(roomId, null, LAN_LIMITS.history)
  }

  /** Host nhắn vào phòng (không cần mở trang web). */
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

  /** Tên của host đổi thì báo cho mọi phòng. */
  hostRenamed(): void {
    for (const state of this.rooms.values()) this.broadcast(state, 'members', this.membersOf(state))
    this.changed()
  }

  /** Mời một thiết bị ra khỏi phòng (vào lại được). */
  kick(roomId: string, memberId: string): void {
    const state = this.rooms.get(roomId)
    const member = [...(state?.members.values() ?? [])].find((m) => publicId(m.deviceId) === memberId)
    if (!state || !member) return
    this.remove(state, member, true)
  }

  /** Chặn hẳn một thiết bị (ở mọi phòng) cho tới khi bỏ chặn. Cùng địa chỉ MAC thì chặn luôn, nên đổi mã trình duyệt cũng vô ích. */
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
    // Cùng một máy có thể có nhiều mã trình duyệt đã bị chặn: bỏ chặn cả nhóm.
    for (const other of this.devices.values()) {
      if (other.blocked && (other.id === device.id || (device.mac && other.mac === device.mac))) {
        other.blocked = false
        await this.deps.store.saveDevice(other)
      }
    }
    this.changed()
  }

  /** Thiết bị bị chặn, hoặc cùng địa chỉ MAC với một thiết bị bị chặn. */
  private isBlocked(device: StoredDevice | undefined): boolean {
    if (!device) return false
    if (device.blocked) return true
    return !!device.mac && [...this.devices.values()].some((d) => d.blocked && d.mac === device.mac)
  }

  /** Mini app đăng ký cách xử lý một loại chia sẻ. Trả về hàm huỷ đăng ký. */
  registerShare(handler: LanShareHandler): () => void {
    this.handlers.set(handler.kind, handler)
    return () => {
      if (this.handlers.get(handler.kind) === handler) this.handlers.delete(handler.kind)
    }
  }

  /** Các mục đang chia sẻ (lọc theo loại nếu cần), kèm tên phòng. */
  shareList(kind?: string): (LanShareInfo & { key: string; roomId: string; roomName: string; createdAt: number })[] {
    return [...this.shares.values()]
      .filter((s) => (!kind || s.kind === kind) && this.rooms.has(s.roomId))
      .map((s) => ({ id: s.id, kind: s.kind, title: s.title, key: s.key, roomId: s.roomId, roomName: this.rooms.get(s.roomId)!.room.name, createdAt: s.createdAt }))
      .sort((a, b) => b.createdAt - a.createdAt)
  }

  /**
   * Chia sẻ một mục vào phòng: mỗi (phòng, loại, khoá) chỉ có một mục, chia sẻ lại thì dùng lại link cũ.
   * Lần đầu thì đăng thẻ mời vào chat để mọi người trong phòng bấm mở; chia sẻ lại không đăng thêm.
   */
  async shareTo(roomId: string, part: { kind: string; title: string; key?: string }): Promise<LanShareInfo> {
    const state = this.rooms.get(roomId)
    if (!state) throw new Error('Không có phòng này')
    if (!this.handlers.has(part.kind)) throw new Error('Mini app này chưa sẵn sàng để chia sẻ')
    const before = [...this.shares.values()].find((s) => s.roomId === roomId && s.kind === part.kind && s.key === (part.key ?? ''))
    const share: StoredShare = { id: before?.id ?? randomBytes(9).toString('base64url'), roomId, kind: part.kind, key: part.key ?? '', title: part.title, createdAt: before?.createdAt ?? this.now() }
    this.shares.set(share.id, share)
    await this.deps.store.saveShare(share)
    const info = { id: share.id, kind: share.kind, title: share.title }
    if (!before) await this.post(state, { from: HOST_ID, name: this.deps.hostName(), host: true, text: share.title, share: info })
    this.changed()
    return info
  }

  /** Dừng chia sẻ: link cũ không mở được nữa. */
  async unshare(shareId: string): Promise<void> {
    if (!this.shares.delete(shareId)) return
    await this.deps.store.deleteShare(shareId)
    this.changed()
  }

  // ---- bên trong ----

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
      // Kết nối đã đứt: sự kiện close sẽ dọn.
    }
  }

  /** Giữ các kết nối chat không bị router hay iOS cắt vì im lặng quá lâu. */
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
    // Máy chủ tự mở trang của mình (localhost) thì vào phòng của mạng chính.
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

    // Hỏi "mục này còn không" khi chưa vào phòng: link đã dừng thì hiện trang lạc đường ngay, khỏi bắt nhập tên.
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
        const address = plainAddress(req.socket.remoteAddress ?? '')
        const now = this.now()
        const device: StoredDevice = { id, name: cleanName(body.name, before?.name ?? 'Khách'), address, mac: before?.mac ?? '', blocked: before?.blocked ?? false, firstSeen: before?.firstSeen ?? now, lastSeen: now }
        // MAC đọc lại mỗi lần vào: điện thoại có thể đã đổi địa chỉ Wi‑Fi riêng tư.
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

  /** Khách xem (GET) hoặc làm việc (POST /act) trong một mục chia sẻ; việc thật do bộ xử lý của mini app làm. */
  private async shareApi(req: IncomingMessage, res: ServerResponse, url: URL, state: RoomState, id: string, act: boolean, fileId?: string): Promise<void> {
    const share = this.shares.get(id)
    // Mục của phòng khác (mạng khác) thì coi như không có.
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

    // Điện thoại nối lại sau khi khoá màn hình gửi kèm mã tin cuối đã nhận, nên chỉ phát bù phần còn thiếu.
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
    // Trang web chạy ở nhiều địa chỉ (/, /s/<id>…) nên chỉ lấy phần từ "assets/" trở đi.
    const at = path.lastIndexOf('/assets/')
    const file = at >= 0 ? path.slice(at + 1) : path === LAN_CARD.image ? LAN_CARD.image.slice(1) : 'web.html'
    const root = normalize(this.deps.webRoot)
    const full = normalize(join(root, file))
    if (!full.startsWith(root + sep)) throw new HttpError(403, 'forbidden')
    let body: Buffer
    try {
      body = await readFile(full)
    } catch {
      if (at >= 0 || file !== 'web.html') throw new HttpError(404, 'not-found')
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
      return void res.end('Chưa có bản web của Our Globe. Hãy chạy "npm run build" rồi mở lại app.')
    }
    // Thiệp mời: điền tên phòng và địa chỉ vào các thẻ og: để dán link ra chat là hiện thiệp.
    if (file === 'web.html') body = Buffer.from(this.withCard(body.toString('utf8'), req))
    const type = extname(full)
    const headers: Record<string, string> = {
      'Content-Type': MIME[type] ?? 'application/octet-stream',
      'Cache-Control': at >= 0 ? 'public, max-age=31536000, immutable' : file === 'web.html' ? 'no-cache' : 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff'
    }
    if (COMPRESSIBLE.has(type) && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
      const key = `${full}:${body.length}`
      let packed = this.zipped.get(key)
      if (!packed) this.zipped.set(key, (packed = await gzipAsync(body)))
      body = packed
      headers['Content-Encoding'] = 'gzip'
      headers.Vary = 'Accept-Encoding'
    }
    // Địa chỉ lạ vẫn nhận trang web (để hiện trang "lạc đường" dễ thương) nhưng với mã 404 cho trình duyệt và công cụ tìm kiếm biết.
    const known = path === '/' || shareIdOf(path) !== null
    res.writeHead(file === 'web.html' && !known ? 404 : 200, headers)
    res.end(body)
  }

  /** Thay các chỗ giữ chỗ `__OG_…__` của web.html bằng thông tin thật của phòng này. */
  private withCard(html: string, req: IncomingMessage): string {
    const origin = `http://${req.headers.host ?? 'localhost'}`
    const room = this.roomOf(req)?.room.name
    return html
      .replaceAll('__OG_URL__', escapeHtml(`${origin}${req.url ?? '/'}`))
      .replaceAll('__OG_IMAGE__', escapeHtml(`${origin}${LAN_CARD.image}`))
      .replaceAll('__OG_TITLE__', escapeHtml(room ? LAN_CARD.title(room) : 'Our Globe'))
      .replaceAll('__OG_DESCRIPTION__', escapeHtml(LAN_CARD.description))
  }
}
