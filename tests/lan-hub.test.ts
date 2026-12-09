import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanHub } from '../src/core/main/lan/hub'
import type { LanStore, StoredDevice } from '../src/core/main/lan/store'
import { ShareDenied, type LanShareHandler, type ShareContext, type StoredShare } from '../src/core/main/lan/share'
import { HOST_ID, LAN_LIMITS, type LanHostEvent, type LanMessage, type LanRoom } from '../src/core/shared/lan'

function memoryStore(): LanStore {
  const rooms = new Map<string, LanRoom>()
  const devices = new Map<string, StoredDevice>()
  const messages: LanMessage[] = []
  const shares = new Map<string, StoredShare>()
  return {
    rooms: async () => [...rooms.values()],
    saveRoom: async (room) => void rooms.set(room.id, room),
    messages: async (roomId, after, limit) => {
      const own = messages.filter((m) => m.roomId === roomId)
      return after === null ? own.slice(-limit) : own.filter((m) => m.id > after).slice(0, limit)
    },
    addMessage: async (message) => {
      const saved = { ...message, id: messages.length + 1 }
      messages.push(saved)
      return saved
    },
    prune: async () => {},
    devices: async () => [...devices.values()],
    saveDevice: async (device) => void devices.set(device.id, { ...device }),
    shares: async () => [...shares.values()],
    saveShare: async (share) => void shares.set(share.id, { ...share }),
    deleteShare: async (id) => void shares.delete(id)
  }
}

interface Seen {
  event: string
  data: any
  id?: string
}

let hub: LanHub
let base: string
let root: string
let events: LanHostEvent[]
/** MAC mà máy chủ "đọc được" cho thiết bị đang vào. */
let mac: string | null = null
const aborts: AbortController[] = []
const A = 'device-aaaaaaaaaaaaaaaa'
const B = 'device-bbbbbbbbbbbbbbbb'

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })

/** Mở dòng chat và gom các sự kiện nhận được. */
async function listen(device: string, lastId?: number) {
  const abort = new AbortController()
  aborts.push(abort)
  const res = await fetch(`${base}/api/stream?device=${device}`, { signal: abort.signal, headers: lastId ? { 'Last-Event-ID': String(lastId) } : {} })
  const seen: Seen[] = []
  if (res.status === 200) {
    void (async () => {
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read().catch(() => ({ value: undefined, done: true }))
        if (done) return
        buffer += decoder.decode(value)
        for (let end = buffer.indexOf('\n\n'); end >= 0; end = buffer.indexOf('\n\n')) {
          const block = buffer.slice(0, end)
          buffer = buffer.slice(end + 2)
          const event = block.match(/^event: (.+)$/m)?.[1]
          const data = block.match(/^data: (.+)$/m)?.[1]
          if (event && data) seen.push({ event, data: JSON.parse(data), id: block.match(/^id: (.+)$/m)?.[1] })
        }
      }
    })()
  }
  return { status: res.status, seen, close: () => abort.abort(), has: (event: string) => seen.filter((s) => s.event === event) }
}

async function enter(device: string, name: string) {
  const res = await post('/api/join', { device, name })
  return { status: res.status, body: await res.json() }
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'lan-'))
  await mkdir(join(root, 'assets'))
  await writeFile(join(root, 'web.html'), '<html><head><meta property="og:title" content="__OG_TITLE__" /><meta property="og:image" content="__OG_IMAGE__" /><meta property="og:url" content="__OG_URL__" /><meta property="og:description" content="__OG_DESCRIPTION__" /></head>trang web</html>')
  await writeFile(join(root, 'og-card.jpg'), 'anh-thiep')
  await writeFile(join(root, 'assets', 'app.js'), 'console.log(1)')
  events = []
  mac = null
  hub = new LanHub({ store: memoryStore(), webRoot: root, hostName: () => 'Chủ phòng', resolveMac: async () => mac, onChange: (e) => events.push(e), graceMs: 40 })
  await hub.load()
  await hub.setNetworks([{ id: 'r-abc', name: 'Nhà mình', address: '127.0.0.1' }])
  base = `http://127.0.0.1:${await hub.start(47900)}`
})

afterEach(async () => {
  aborts.splice(0).forEach((a) => a.abort())
  hub.stop()
  await rm(root, { recursive: true, force: true })
})

describe('máy chủ phòng nội bộ', () => {
  it('cho biết phòng của mạng đang kết nối', async () => {
    const info = await (await fetch(`${base}/api/info`)).json()
    expect(info).toEqual({ room: { id: 'r-abc', name: 'Nhà mình' }, hostName: 'Chủ phòng' })
  })

  it('vào phòng không cần duyệt: có tên là vào, nhận lịch sử và danh sách người trong phòng', async () => {
    const { status, body } = await enter(A, '  Lan  ')
    expect(status).toBe(200)
    expect(body.me.name).toBe('Lan')
    const stream = await listen(A)
    await vi.waitFor(() => expect(stream.has('hello')).toHaveLength(1))
    const hello = stream.has('hello')[0]!.data
    expect(hello.room.id).toBe('r-abc')
    expect(hello.members.map((m: { name: string }) => m.name)).toEqual(['Chủ phòng', 'Lan'])
    expect(hello.members[0].id).toBe(HOST_ID)
  })

  it('tên trống thì thành "Khách", mã bí mật của thiết bị không lộ ra ngoài', async () => {
    const { body } = await enter(A, '   ')
    expect(body.me.name).toBe('Khách')
    expect(JSON.stringify(body)).not.toContain(A)
  })

  it('chat qua lại giữa hai thiết bị và host', async () => {
    await enter(A, 'Lan')
    await enter(B, 'Bình')
    const a = await listen(A)
    const b = await listen(B)
    await vi.waitFor(() => expect(b.has('members').at(-1)?.data).toHaveLength(3))

    expect((await post('/api/say', { device: A, text: 'chào cả nhà' })).status).toBe(204)
    await hub.say('r-abc', 'host đây')
    await vi.waitFor(() => expect(b.has('message').map((m) => m.data.text)).toEqual(['chào cả nhà', 'host đây']))
    expect(a.has('message')).toHaveLength(2)
    expect(b.has('message')[1]!.data).toMatchObject({ name: 'Chủ phòng', host: true, from: HOST_ID })
    expect(events.filter((e) => e.type === 'message')).toHaveLength(2)
  })

  it('đổi tên giữa chừng thì mọi người thấy tên mới', async () => {
    await enter(A, 'Lan')
    await enter(B, 'Bình')
    const b = await listen(B)
    await listen(A)
    await post('/api/rename', { device: A, name: 'Lan Anh' })
    await vi.waitFor(() => expect(b.has('members').at(-1)?.data.map((m: { name: string }) => m.name)).toContain('Lan Anh'))
  })

  it('nối lại sau khi mất kết nối chỉ nhận bù phần tin còn thiếu', async () => {
    await enter(A, 'Lan')
    const first = await listen(A)
    await vi.waitFor(() => expect(first.has('hello')).toHaveLength(1))
    await post('/api/say', { device: A, text: 'một' })
    await vi.waitFor(() => expect(first.has('message')).toHaveLength(1))
    first.close()
    await hub.say('r-abc', 'hai')
    await hub.say('r-abc', 'ba')
    const again = await listen(A, Number(first.has('message')[0]!.id))
    await vi.waitFor(() => expect(again.has('hello')).toHaveLength(1))
    expect(again.has('hello')[0]!.data.messages.map((m: LanMessage) => m.text)).toEqual(['hai', 'ba'])
  })

  it('chập chờn ngắn không bị tính là rời phòng, mất hẳn thì rời', async () => {
    await enter(A, 'Lan')
    const first = await listen(A)
    await vi.waitFor(() => expect(first.has('hello')).toHaveLength(1))
    first.close()
    const second = await listen(A)
    await vi.waitFor(() => expect(second.has('hello')).toHaveLength(1))
    await new Promise((r) => setTimeout(r, 120))
    expect(hub.status().rooms[0]!.members).toHaveLength(1)
    second.close()
    await vi.waitFor(() => expect(hub.status().rooms[0]!.members).toHaveLength(0))
  })

  it('chưa vào phòng (chưa mở dòng chat) thì không nhắn được', async () => {
    await enter(A, 'Lan')
    expect((await post('/api/say', { device: A, text: 'xin chào' })).status).toBe(409)
    expect((await post('/api/say', { device: 'device-chuaquajoin0000', text: 'xin chào' })).status).toBe(401)
  })

  it('chặn nhắn dồn dập', async () => {
    await enter(A, 'Lan')
    await listen(A)
    await vi.waitFor(() => expect(hub.status().rooms[0]!.members).toHaveLength(1))
    const statuses: number[] = []
    for (let i = 0; i < LAN_LIMITS.burst + 2; i++) statuses.push((await post('/api/say', { device: A, text: `tin ${i}` })).status)
    expect(statuses.slice(0, LAN_LIMITS.burst).every((s) => s === 204)).toBe(true)
    expect(statuses.slice(LAN_LIMITS.burst)).toEqual([429, 429])
  })

  it('mời ra thì thiết bị nhận thông báo và bị ngắt, vào lại được', async () => {
    const { body } = await enter(A, 'Lan')
    const a = await listen(A)
    await vi.waitFor(() => expect(a.has('hello')).toHaveLength(1))
    hub.kick('r-abc', body.me.id)
    await vi.waitFor(() => expect(a.has('kicked')).toHaveLength(1))
    expect(hub.status().rooms[0]!.members).toHaveLength(0)
    expect((await enter(A, 'Lan')).status).toBe(200)
  })

  it('chặn thiết bị thì không vào lại được cho tới khi bỏ chặn', async () => {
    const { body } = await enter(A, 'Lan')
    const a = await listen(A)
    await vi.waitFor(() => expect(a.has('hello')).toHaveLength(1))
    await hub.block(body.me.id)
    await vi.waitFor(() => expect(a.has('kicked')).toHaveLength(1))
    expect((await enter(A, 'Lan')).status).toBe(403)
    expect((await listen(A)).status).toBe(403)
    expect(hub.status().blocked).toEqual([{ id: body.me.id, name: 'Lan', address: '127.0.0.1', mac: '' }])
    await hub.unblock(body.me.id)
    expect((await enter(A, 'Lan')).status).toBe(200)
  })

  it('từ chối yêu cầu từ trang web khác hoặc không phải JSON', async () => {
    expect((await post('/api/join', { device: A, name: 'x' }, { Origin: 'http://evil.example' })).status).toBe(403)
    const plain = await fetch(`${base}/api/join`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ device: A, name: 'x' }) })
    expect(plain.status).toBe(415)
    expect((await post('/api/join', { device: 'ngan', name: 'x' })).status).toBe(400)
  })

  it('phục vụ trang web ở mọi địa chỉ, tài nguyên tìm theo assets/, không cho đọc ra ngoài thư mục', async () => {
    for (const path of ['/', '/s/abc123']) expect(await (await fetch(`${base}${path}`)).text()).toContain('trang web')
    expect(await (await fetch(`${base}/s/abc123/assets/app.js`)).text()).toBe('console.log(1)')
    expect((await fetch(`${base}/assets/khong-co.js`)).status).toBe(404)
    // %2f giữ nguyên qua bộ đọc địa chỉ, tới tận lúc giải mã: đây mới là đường thử thoát khỏi thư mục.
    expect((await fetch(`${base}/assets/..%2f..%2fetc%2fpasswd`)).status).toBe(403)
    expect((await fetch(`${base}/assets/..%2fweb.html`)).status).toBe(200)
  })

  it('thiệp mời: trang mang tên phòng, ảnh và địa chỉ đúng của máy chủ, tên lạ được thoát ký tự', async () => {
    const html = await (await fetch(`${base}/s/abc`)).text()
    expect(html).toContain('og:title" content="Vào phòng “Nhà mình” trên Our Globe"')
    expect(html).toContain(`og:image" content="${base}/og-card.jpg"`)
    expect(html).toContain(`og:url" content="${base}/s/abc"`)
    expect(html).not.toContain('__OG_')
    await hub.renameRoom('r-abc', '"><script>x</script>')
    const risky = await (await fetch(`${base}/`)).text()
    expect(risky).not.toContain('<script>x</script>')
    expect(risky).toContain('&quot;&gt;&lt;script&gt;')
  })

  it('phục vụ ảnh thiệp, không phục vụ tệp lạ ở thư mục gốc', async () => {
    const card = await fetch(`${base}/og-card.jpg`)
    expect(card.status).toBe(200)
    expect(card.headers.get('content-type')).toBe('image/jpeg')
    expect(await card.text()).toBe('anh-thiep')
  })

  it('đọc MAC của thiết bị khi vào phòng và cho host thấy', async () => {
    mac = 'aabbccddeeff'
    await enter(A, 'Lan')
    await listen(A)
    await vi.waitFor(() => expect(hub.status().rooms[0]!.members).toHaveLength(1))
    expect(hub.status().rooms[0]!.members[0]).toMatchObject({ name: 'Lan', address: '127.0.0.1', mac: 'aabbccddeeff' })
  })

  it('chặn theo MAC: xoá dữ liệu trình duyệt để lấy mã mới cũng không vào lại được', async () => {
    mac = 'aabbccddeeff'
    const { body } = await enter(A, 'Lan')
    await hub.block(body.me.id)
    // Cùng máy (cùng MAC) nhưng mã trình duyệt mới.
    expect((await enter(B, 'Lan mới')).status).toBe(403)
    // Máy khác thì vẫn vào được.
    mac = '112233445566'
    expect((await enter(B, 'Bình')).status).toBe(200)
    // Bỏ chặn một mã thì cả máy được vào lại.
    mac = 'aabbccddeeff'
    await hub.unblock(body.me.id)
    expect((await enter(A, 'Lan')).status).toBe(200)
  })

  it('nén gzip bản web khi trình duyệt chấp nhận, không nén thì trả nguyên bản', async () => {
    // fetch của Node tự giải nén nên so nội dung; tiêu đề cho biết đã nén thật.
    const zipped = await fetch(`${base}/assets/app.js`, { headers: { 'Accept-Encoding': 'gzip' } })
    expect(zipped.headers.get('content-encoding')).toBe('gzip')
    expect(await zipped.text()).toBe('console.log(1)')
    const plain = await fetch(`${base}/assets/app.js`, { headers: { 'Accept-Encoding': 'identity' } })
    expect(plain.headers.get('content-encoding')).toBeNull()
    expect(await plain.text()).toBe('console.log(1)')
  })

  it('mỗi mạng một phòng: mạng không còn kết nối thì phòng tắt nhưng vẫn giữ', async () => {
    await hub.setNetworks([{ id: 'r-abc', name: 'Nhà mình', address: '127.0.0.1' }, { id: 'r-xyz', name: 'Quán cà phê', address: '10.0.0.5' }])
    expect(hub.status().rooms.map((r) => [r.name, r.online, r.url?.replace(/:\d+/, ':P')])).toEqual([
      ['Nhà mình', true, 'http://127.0.0.1:P/'],
      ['Quán cà phê', true, 'http://10.0.0.5:P/']
    ])
    await hub.setNetworks([{ id: 'r-xyz', name: 'Quán cà phê', address: '10.0.0.5' }])
    expect(hub.status().rooms.map((r) => [r.name, r.online])).toEqual([['Quán cà phê', true], ['Nhà mình', false]])
    expect(hub.onlineRooms().map((r) => r.id)).toEqual(['r-xyz'])
  })

  it('host đổi tên phòng thì phòng và người trong phòng đều biết', async () => {
    await enter(A, 'Lan')
    const a = await listen(A)
    await vi.waitFor(() => expect(a.has('hello')).toHaveLength(1))
    await hub.renameRoom('r-abc', '  Nhà bà ngoại ')
    await vi.waitFor(() => expect(a.has('room')[0]?.data).toEqual({ id: 'r-abc', name: 'Nhà bà ngoại' }))
    expect(hub.status().rooms[0]!.name).toBe('Nhà bà ngoại')
  })

  it('tắt máy chủ thì mọi kết nối đóng và trang không còn trả lời', async () => {
    await enter(A, 'Lan')
    await listen(A)
    hub.stop()
    expect(hub.status()).toMatchObject({ running: false, port: null })
    await expect(fetch(`${base}/api/info`)).rejects.toThrow()
  })

  it('địa chỉ lạ vẫn trả trang web nhưng mã 404; trang chính và mục chia sẻ thì 200', async () => {
    expect((await fetch(`${base}/`)).status).toBe(200)
    expect((await fetch(`${base}/s/abcdef123456`)).status).toBe(200)
    const lost = await fetch(`${base}/khong-co-trang-nay`)
    expect(lost.status).toBe(404)
    expect(lost.headers.get('content-type')).toContain('text/html')
    expect((await fetch(`${base}/s/ngan`)).status).toBe(404)
  })

  describe('chia sẻ của mini app', () => {
    const seen: { kind: 'view' | 'act'; context: ShareContext; action?: unknown }[] = []
    let fail: Error | null = null
    const handler: LanShareHandler = {
      kind: 'vuon',
      view: async (context) => {
        seen.push({ kind: 'view', context })
        return { hello: context.device.name }
      },
      file: async (_context, id) => (id === 'abcd-1234' ? new Uint8Array([1, 2, 3]) : null),
      act: async (context, action) => {
        seen.push({ kind: 'act', context, action })
        if (fail) throw fail
        return { done: action }
      }
    }
    const get = (path: string) => fetch(`${base}${path}`)

    beforeEach(() => {
      seen.length = 0
      fail = null
    })

    it('chia sẻ vào phòng thì đăng thẻ mời vào chat và dùng lại link khi chia sẻ lần nữa', async () => {
      hub.registerShare(handler)
      await enter(A, 'Lan')
      const a = await listen(A)
      await vi.waitFor(() => expect(a.has('hello')).toHaveLength(1))
      const first = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn cây của mình' })
      await vi.waitFor(() => expect(a.has('message')).toHaveLength(1))
      expect(a.has('message')[0]!.data).toMatchObject({ host: true, text: 'Vườn cây của mình', share: first })
      expect(first.id).toMatch(/^[A-Za-z0-9_-]{12}$/)
      const again = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn cây (đổi tên)' })
      expect(again.id).toBe(first.id)
      expect(a.has('message')).toHaveLength(1)
      expect(hub.status().shares).toMatchObject([{ id: first.id, kind: 'vuon', roomId: 'r-abc', roomName: 'Nhà mình', title: 'Vườn cây (đổi tên)' }])
    })

    it('cùng loại nhưng khác khoá thì là mục khác, bộ xử lý nhận đúng khoá', async () => {
      hub.registerShare(handler)
      const one = await hub.shareTo('r-abc', { kind: 'vuon', key: 'mot', title: 'Một' })
      const two = await hub.shareTo('r-abc', { kind: 'vuon', key: 'hai', title: 'Hai' })
      expect(two.id).not.toBe(one.id)
      expect((await hub.shareTo('r-abc', { kind: 'vuon', key: 'mot', title: 'Một' })).id).toBe(one.id)
      await enter(A, 'Lan')
      await get(`/api/share/${two.id}?device=${A}`)
      expect(seen.at(-1)!.context.key).toBe('hai')
      expect(hub.shareList('vuon').map((s) => s.key).sort()).toEqual(['hai', 'mot'])
    })

    it('thẻ mời còn trong lịch sử chat cho người vào sau', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      await enter(B, 'Bình')
      const b = await listen(B)
      await vi.waitFor(() => expect(b.has('hello')).toHaveLength(1))
      expect(b.has('hello')[0]!.data.messages[0].share).toEqual(info)
    })

    it('không chia sẻ được vào phòng không có hoặc khi mini app chưa đăng ký', async () => {
      await expect(hub.shareTo('r-abc', { kind: 'vuon', title: 'x' })).rejects.toThrow('chưa sẵn sàng')
      hub.registerShare(handler)
      await expect(hub.shareTo('r-khong-co', { kind: 'vuon', title: 'x' })).rejects.toThrow('Không có phòng')
    })

    it('khách xem: bộ xử lý nhận đúng thiết bị, kèm các dấu hiệu nhận ra máy', async () => {
      mac = 'aabbccddeeff'
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      await enter(A, 'Lan')
      const res = await get(`/api/share/${info.id}?device=${A}`)
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ share: info, view: { hello: 'Lan' } })
      const { device } = seen[0]!.context
      expect(device).toMatchObject({ name: 'Lan', address: '127.0.0.1', keys: [`d-${A}`, 'm-aabbccddeeff'] })
      expect(device.id).toMatch(/^[0-9a-f]{8}$/)
      expect(JSON.stringify(device)).not.toContain(`"${A}"`)
    })

    it('khách làm việc: dữ liệu gửi lên chuyển nguyên cho bộ xử lý, kết quả trả về là dữ liệu xem mới', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      await enter(A, 'Lan')
      const res = await post(`/api/share/${info.id}/act`, { device: A, action: { type: 'water' } })
      expect(res.status).toBe(200)
      expect((await res.json()).view).toEqual({ done: { type: 'water' } })
      expect(seen.at(-1)).toMatchObject({ kind: 'act', action: { type: 'water' } })
    })

    it('bộ xử lý từ chối thì khách nhận lời nhắn gốc (409), lỗi bất ngờ thì không lộ chi tiết (500)', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      await enter(A, 'Lan')
      fail = new ShareDenied('Bạn vừa tưới rồi, 10 phút nữa nhé')
      const denied = await post(`/api/share/${info.id}/act`, { device: A, action: {} })
      expect(denied.status).toBe(409)
      expect(await denied.json()).toEqual({ error: 'denied', message: 'Bạn vừa tưới rồi, 10 phút nữa nhé' })
      fail = new Error('lỗi nội bộ: /Users/abc/secret.db')
      const broken = await post(`/api/share/${info.id}/act`, { device: A, action: {} })
      expect(broken.status).toBe(500)
      expect(JSON.stringify(await broken.json())).not.toContain('secret')
    })

    it('chặn người lạ: chưa vào phòng, bị chặn, sai mã hoặc sai cách gọi', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      expect((await get(`/api/share/${info.id}?device=${A}`)).status).toBe(401)
      expect((await get(`/api/share/khongcoid123?device=${A}`)).status).toBe(404)
      const { body } = await enter(A, 'Lan')
      expect((await get(`/api/share/${info.id}?device=${A}`)).status).toBe(200)
      expect((await post(`/api/share/${info.id}`, { device: A })).status).toBe(405)
      expect((await get(`/api/share/${info.id}/act`)).status).toBe(405)
      await hub.block(body.me.id)
      expect((await get(`/api/share/${info.id}?device=${A}`)).status).toBe(403)
      expect(seen.filter((s) => s.kind === 'act')).toHaveLength(0)
    })

    it('tải file đi kèm: đúng mã thì trả nội dung, mã lạ hoặc chưa vào phòng thì không', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      expect((await get(`/api/share/${info.id}/file/abcd-1234?device=${A}`)).status).toBe(401)
      await enter(A, 'Lan')
      const ok = await get(`/api/share/${info.id}/file/abcd-1234?device=${A}`)
      expect(ok.status).toBe(200)
      expect([...new Uint8Array(await ok.arrayBuffer())]).toEqual([1, 2, 3])
      expect((await get(`/api/share/${info.id}/file/khac-5678?device=${A}`)).status).toBe(404)
      expect((await get(`/api/share/${info.id}/file/..%2f..%2fsecret?device=${A}`)).status).toBeGreaterThanOrEqual(400)
    })

    it('hỏi mục còn không: khỏi cần vào phòng; mã lạ hoặc đã dừng thì 404', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      expect((await get(`/api/share/${info.id}/exists`)).status).toBe(200)
      expect((await get(`/api/share/khongcoid123/exists`)).status).toBe(404)
      await hub.unshare(info.id)
      expect((await get(`/api/share/${info.id}/exists`)).status).toBe(404)
    })

    it('dừng chia sẻ thì link không mở được nữa; mini app chưa đăng ký thì báo chưa sẵn sàng', async () => {
      const off = hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'vuon', title: 'Vườn' })
      await enter(A, 'Lan')
      off()
      expect((await get(`/api/share/${info.id}?device=${A}`)).status).toBe(503)
      hub.registerShare(handler)
      expect((await get(`/api/share/${info.id}?device=${A}`)).status).toBe(200)
      await hub.unshare(info.id)
      expect((await get(`/api/share/${info.id}?device=${A}`)).status).toBe(404)
      expect(hub.status().shares).toEqual([])
    })
  })
})
