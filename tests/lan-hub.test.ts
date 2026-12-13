import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { get } from 'node:http'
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
    clear: async (roomId) => void messages.splice(0, messages.length, ...messages.filter((m) => m.roomId !== roomId)),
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
/** The MAC the server "can read" for the device that is joining. */
let mac: string | null = null
const aborts: AbortController[] = []
const A = 'device-aaaaaaaaaaaaaaaa'
const B = 'device-bbbbbbbbbbbbbbbb'

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })

/** Opens the chat stream and collects the events received. */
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
  for (const kind of ['room', 'garden', 'dream']) await writeFile(join(root, `og-${kind}.jpg`), `anh-${kind}`)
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

describe('internal room server', () => {
  it('reports the room of the connected network', async () => {
    const info = await (await fetch(`${base}/api/info`)).json()
    expect(info).toEqual({ room: { id: 'r-abc', name: 'Nhà mình' }, hostName: 'Chủ phòng' })
  })

  it('joining a room needs no approval: a name is enough, receives history and the list of people in the room', async () => {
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

  it("an empty name becomes \"Guest\", the device's secret id never leaks out", async () => {
    const { body } = await enter(A, '   ')
    expect(body.me.name).toBe('Khách')
    expect(JSON.stringify(body)).not.toContain(A)
  })

  it('chat back and forth between two devices and the host', async () => {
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

  it('clearing the conversation wipes the history and tells the guests and the host', async () => {
    await enter(A, 'Lan')
    const a = await listen(A)
    await hub.say('r-abc', 'một')
    await vi.waitFor(() => expect(a.has('message')).toHaveLength(1))
    await hub.clearHistory('r-abc')
    await vi.waitFor(() => expect(a.has('cleared')).toHaveLength(1))
    expect(await hub.history('r-abc')).toEqual([])
    expect(events).toContainEqual({ type: 'cleared', roomId: 'r-abc' })
  })

  it('renaming midway makes everyone see the new name', async () => {
    await enter(A, 'Lan')
    await enter(B, 'Bình')
    const b = await listen(B)
    await listen(A)
    await post('/api/rename', { device: A, name: 'Lan Anh' })
    await vi.waitFor(() => expect(b.has('members').at(-1)?.data.map((m: { name: string }) => m.name)).toContain('Lan Anh'))
  })

  it('reconnecting after a disconnect receives only the missing messages', async () => {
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

  it('a short flicker does not count as leaving the room, a full loss does', async () => {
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

  it('cannot post before joining the room (before opening the chat stream)', async () => {
    await enter(A, 'Lan')
    expect((await post('/api/say', { device: A, text: 'xin chào' })).status).toBe(409)
    expect((await post('/api/say', { device: 'device-chuaquajoin0000', text: 'xin chào' })).status).toBe(401)
  })

  it('blocks rapid-fire posting', async () => {
    await enter(A, 'Lan')
    await listen(A)
    await vi.waitFor(() => expect(hub.status().rooms[0]!.members).toHaveLength(1))
    const statuses: number[] = []
    for (let i = 0; i < LAN_LIMITS.burst + 2; i++) statuses.push((await post('/api/say', { device: A, text: `tin ${i}` })).status)
    expect(statuses.slice(0, LAN_LIMITS.burst).every((s) => s === 204)).toBe(true)
    expect(statuses.slice(LAN_LIMITS.burst)).toEqual([429, 429])
  })

  it('kicking makes the device receive a notice and be disconnected, it can rejoin', async () => {
    const { body } = await enter(A, 'Lan')
    const a = await listen(A)
    await vi.waitFor(() => expect(a.has('hello')).toHaveLength(1))
    hub.kick('r-abc', body.me.id)
    await vi.waitFor(() => expect(a.has('kicked')).toHaveLength(1))
    expect(hub.status().rooms[0]!.members).toHaveLength(0)
    expect((await enter(A, 'Lan')).status).toBe(200)
  })

  it('blocking a device keeps it out until unblocked', async () => {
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

  it('rejects requests from another web page or not JSON', async () => {
    expect((await post('/api/join', { device: A, name: 'x' }, { Origin: 'http://evil.example' })).status).toBe(403)
    const plain = await fetch(`${base}/api/join`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ device: A, name: 'x' }) })
    expect(plain.status).toBe(415)
    expect((await post('/api/join', { device: 'ngan', name: 'x' })).status).toBe(400)
  })

  it('refuses a domain name pointed at this machine, and a new device without the invite key', async () => {
    const asked = (host: string) => new Promise<number>((resolve) => get(`${base}/api/info`, { headers: { host } }, (res) => resolve(res.statusCode!)))
    expect(await asked('rebind.evil.example')).toBe(403)
    expect(await asked('macbook.local:47900')).toBe(200)

    const guarded = new LanHub({ store: memoryStore(), webRoot: root, hostName: () => 'Chủ phòng', onChange: () => {}, joinKey: () => 'secret-key' })
    await guarded.load()
    await guarded.setNetworks([{ id: 'r-abc', name: 'Nhà mình', address: '127.0.0.1' }])
    const url = `http://127.0.0.1:${await guarded.start(47920)}`
    const join = (key?: string) => fetch(`${url}/api/join`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: A, name: 'x', key }) })
    expect((await join()).status).toBe(401)
    expect((await join('wrong')).status).toBe(401)
    expect((await join('secret-key')).status).toBe(200)
    // Known from now on, so it gets back in even without the link.
    expect((await join()).status).toBe(200)
    expect(guarded.status().rooms[0]!.url).toContain('/?k=secret-key')
    guarded.stop()
  })

  it('serves the web page at every address, finds resources under assets/, never reads outside the folder', async () => {
    for (const path of ['/', '/s/abc123']) expect(await (await fetch(`${base}${path}`)).text()).toContain('trang web')
    expect(await (await fetch(`${base}/s/abc123/assets/app.js`)).text()).toBe('console.log(1)')
    expect((await fetch(`${base}/assets/khong-co.js`)).status).toBe(404)
    // %2f survives the address parser until decoding: this is the real path-escape attempt.
    expect((await fetch(`${base}/assets/..%2f..%2fetc%2fpasswd`)).status).toBe(403)
    expect((await fetch(`${base}/assets/..%2fweb.html`)).status).toBe(200)
  })

  it("invite card: the page carries the room name, the image and the server's real address, odd names are escaped", async () => {
    const html = await (await fetch(`${base}/s/abc`)).text()
    expect(html).toContain('og:title" content="Phòng chat: Vào phòng “Nhà mình” trên Our World"')
    expect(html).toContain(`og:image" content="${base}/og-room.jpg"`)
    expect(html).toContain(`og:url" content="${base}/s/abc"`)
    expect(html).not.toContain('__OG_')
    await hub.renameRoom('r-abc', '"><script>x</script>')
    const risky = await (await fetch(`${base}/`)).text()
    expect(risky).not.toContain('<script>x</script>')
    expect(risky).toContain('&quot;&gt;&lt;script&gt;')
  })

  it("serves each mini app's card image, never serves stray files at the root folder", async () => {
    for (const kind of ['room', 'garden', 'dream']) {
      const card = await fetch(`${base}/og-${kind}.jpg`)
      expect(card.status).toBe(200)
      expect(card.headers.get('content-type')).toBe('image/jpeg')
      expect(await card.text()).toBe(`anh-${kind}`)
    }
    expect((await fetch(`${base}/og-other.jpg`)).headers.get('content-type')).toContain('text/html')
  })

  it("reads the device's MAC when joining the room and shows it to the host", async () => {
    mac = 'aabbccddeeff'
    await enter(A, 'Lan')
    await listen(A)
    await vi.waitFor(() => expect(hub.status().rooms[0]!.members).toHaveLength(1))
    expect(hub.status().rooms[0]!.members[0]).toMatchObject({ name: 'Lan', address: '127.0.0.1', mac: 'aabbccddeeff' })
  })

  it('blocking by MAC: clearing browser data to get a new id still cannot get back in', async () => {
    mac = 'aabbccddeeff'
    const { body } = await enter(A, 'Lan')
    await hub.block(body.me.id)
    // The same machine (same MAC) but a new browser id.
    expect((await enter(B, 'Lan mới')).status).toBe(403)
    // A different machine can still join.
    mac = '112233445566'
    expect((await enter(B, 'Bình')).status).toBe(200)
    // Unblocking one id lets the whole machine back in.
    mac = 'aabbccddeeff'
    await hub.unblock(body.me.id)
    expect((await enter(A, 'Lan')).status).toBe(200)
  })

  it('gzips the web build when the browser accepts it, otherwise returns it as is', async () => {
    // Node's fetch decompresses by itself so compare the content; the header shows it was really compressed.
    const zipped = await fetch(`${base}/assets/app.js`, { headers: { 'Accept-Encoding': 'gzip' } })
    expect(zipped.headers.get('content-encoding')).toBe('gzip')
    expect(await zipped.text()).toBe('console.log(1)')
    const plain = await fetch(`${base}/assets/app.js`, { headers: { 'Accept-Encoding': 'identity' } })
    expect(plain.headers.get('content-encoding')).toBeNull()
    expect(await plain.text()).toBe('console.log(1)')
  })

  it('one room per network: a network no longer connected turns the room off but keeps it', async () => {
    await hub.setNetworks([{ id: 'r-abc', name: 'Nhà mình', address: '127.0.0.1' }, { id: 'r-xyz', name: 'Quán cà phê', address: '10.0.0.5' }])
    expect(hub.status().rooms.map((r) => [r.name, r.online, r.url?.replace(/:\d+/, ':P')])).toEqual([
      ['Nhà mình', true, 'http://127.0.0.1:P/'],
      ['Quán cà phê', true, 'http://10.0.0.5:P/']
    ])
    await hub.setNetworks([{ id: 'r-xyz', name: 'Quán cà phê', address: '10.0.0.5' }])
    expect(hub.status().rooms.map((r) => [r.name, r.online])).toEqual([['Quán cà phê', true], ['Nhà mình', false]])
    expect(hub.onlineRooms().map((r) => r.id)).toEqual(['r-xyz'])
  })

  it('when the host renames the room the room and the people in it all know', async () => {
    await enter(A, 'Lan')
    const a = await listen(A)
    await vi.waitFor(() => expect(a.has('hello')).toHaveLength(1))
    await hub.renameRoom('r-abc', '  Nhà bà ngoại ')
    await vi.waitFor(() => expect(a.has('room')[0]?.data).toEqual({ id: 'r-abc', name: 'Nhà bà ngoại' }))
    expect(hub.status().rooms[0]!.name).toBe('Nhà bà ngoại')
  })

  it('turning off the server closes every connection and the page stops answering', async () => {
    await enter(A, 'Lan')
    await listen(A)
    hub.stop()
    expect(hub.status()).toMatchObject({ running: false, port: null })
    await expect(fetch(`${base}/api/info`)).rejects.toThrow()
  })

  it('an unknown address still returns the web page but with 404; the main page and shared items return 200', async () => {
    expect((await fetch(`${base}/`)).status).toBe(200)
    expect((await fetch(`${base}/s/abcdef123456`)).status).toBe(200)
    const lost = await fetch(`${base}/khong-co-trang-nay`)
    expect(lost.status).toBe(404)
    expect(lost.headers.get('content-type')).toContain('text/html')
    expect((await fetch(`${base}/s/ngan`)).status).toBe(404)
  })

  describe('mini app sharing', () => {
    const seen: { kind: 'view' | 'act'; context: ShareContext; action?: unknown }[] = []
    let fail: Error | null = null
    const handler: LanShareHandler = {
      kind: 'garden',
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

    it('sharing into a room posts an invite card in the chat each time and reuses the link when shared again', async () => {
      hub.registerShare(handler)
      await enter(A, 'Lan')
      const a = await listen(A)
      await vi.waitFor(() => expect(a.has('hello')).toHaveLength(1))
      const first = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn cây của mình' })
      await vi.waitFor(() => expect(a.has('message')).toHaveLength(1))
      expect(a.has('message')[0]!.data).toMatchObject({ host: true, text: 'Vườn cây: Vườn cây của mình', share: first })
      expect(first.id).toMatch(/^[A-Za-z0-9_-]{12}$/)
      const again = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn cây (đổi tên)' })
      expect(again.id).toBe(first.id)
      await vi.waitFor(() => expect(a.has('message')).toHaveLength(2))
      expect(a.has('message')[1]!.data).toMatchObject({ text: 'Vườn cây: Vườn cây (đổi tên)', share: again })
      expect(hub.status().shares).toMatchObject([{ id: first.id, kind: 'garden', roomId: 'r-abc', roomName: 'Nhà mình', title: 'Vườn cây: Vườn cây (đổi tên)' }])
    })

    it("a share link uses the mini app's card: the app name leads the message, the image and description follow the app", async () => {
      const dream = { ...handler, kind: 'dream' as const }
      hub.registerShare(handler)
      hub.registerShare(dream)
      const garden = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vào tưới giúp mình nhé!' })
      const story = await hub.shareTo('r-abc', { kind: 'dream', key: 'd1', title: 'Con mèo biết bay' })
      const gardenPage = await (await fetch(`${base}/s/${garden.id}`)).text()
      expect(gardenPage).toContain('og:title" content="Vườn cây: Vào tưới giúp mình nhé!"')
      expect(gardenPage).toContain(`og:image" content="${base}/og-garden.jpg"`)
      const dreamPage = await (await fetch(`${base}/s/${story.id}`)).text()
      expect(dreamPage).toContain('og:title" content="Nhật ký giấc mơ: Con mèo biết bay"')
      expect(dreamPage).toContain(`og:image" content="${base}/og-dream.jpg"`)
      expect(dreamPage).toContain('og:description" content="Đọc truyện tranh')
    })

    it('rejects a share kind with no card', () => {
      expect(() => hub.registerShare({ ...handler, kind: 'lạ' as never })).toThrow('Chưa có thiệp')
    })

    it('same kind but a different key is a different item, the handler receives the right key', async () => {
      hub.registerShare(handler)
      const one = await hub.shareTo('r-abc', { kind: 'garden', key: 'one', title: 'Một' })
      const two = await hub.shareTo('r-abc', { kind: 'garden', key: 'two', title: 'Hai' })
      expect(two.id).not.toBe(one.id)
      expect((await hub.shareTo('r-abc', { kind: 'garden', key: 'one', title: 'Một' })).id).toBe(one.id)
      await enter(A, 'Lan')
      await get(`/api/share/${two.id}?device=${A}`)
      expect(seen.at(-1)!.context.key).toBe('two')
      expect(hub.shareList('garden').map((s) => s.key).sort()).toEqual(['one', 'two'])
    })

    it('the invite card stays in the chat history for people who join later', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
      await enter(B, 'Bình')
      const b = await listen(B)
      await vi.waitFor(() => expect(b.has('hello')).toHaveLength(1))
      expect(b.has('hello')[0]!.data.messages[0].share).toEqual(info)
    })

    it('cannot share into a room that does not exist or when the mini app has not registered', async () => {
      await expect(hub.shareTo('r-abc', { kind: 'garden', title: 'x' })).rejects.toThrow('chưa sẵn sàng')
      hub.registerShare(handler)
      await expect(hub.shareTo('r-missing', { kind: 'garden', title: 'x' })).rejects.toThrow('Không có phòng')
    })

    it('guest viewing: the handler receives the right device, with the signs identifying the machine', async () => {
      mac = 'aabbccddeeff'
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
      await enter(A, 'Lan')
      const res = await get(`/api/share/${info.id}?device=${A}`)
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ share: info, view: { hello: 'Lan' } })
      const { device } = seen[0]!.context
      expect(device).toMatchObject({ name: 'Lan', address: '127.0.0.1', keys: [`d-${A}`, 'm-aabbccddeeff'] })
      expect(device.id).toMatch(/^[0-9a-f]{8}$/)
      expect(JSON.stringify(device)).not.toContain(`"${A}"`)
    })

    it('guest acting: the data sent up passes unchanged to the handler, the result is the new view data', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
      await enter(A, 'Lan')
      const res = await post(`/api/share/${info.id}/act`, { device: A, action: { type: 'water' } })
      expect(res.status).toBe(200)
      expect((await res.json()).view).toEqual({ done: { type: 'water' } })
      expect(seen.at(-1)).toMatchObject({ kind: 'act', action: { type: 'water' } })
    })

    it('the handler refusing gives the guest the original message (409), an unexpected error leaks no detail (500)', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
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

    it('blocks strangers: not in the room, blocked, wrong id or wrong way of calling', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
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

    it('downloading an attached file: the right id returns the content, an unknown id or not in the room does not', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
      expect((await get(`/api/share/${info.id}/file/abcd-1234?device=${A}`)).status).toBe(401)
      await enter(A, 'Lan')
      const ok = await get(`/api/share/${info.id}/file/abcd-1234?device=${A}`)
      expect(ok.status).toBe(200)
      expect([...new Uint8Array(await ok.arrayBuffer())]).toEqual([1, 2, 3])
      expect((await get(`/api/share/${info.id}/file/khac-5678?device=${A}`)).status).toBe(404)
      expect((await get(`/api/share/${info.id}/file/..%2f..%2fsecret?device=${A}`)).status).toBeGreaterThanOrEqual(400)
    })

    it('asking whether an item still exists: no need to join the room; an unknown or stopped id gives 404', async () => {
      hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
      expect((await get(`/api/share/${info.id}/exists`)).status).toBe(200)
      expect((await get(`/api/share/khongcoid123/exists`)).status).toBe(404)
      await hub.unshare(info.id)
      expect((await get(`/api/share/${info.id}/exists`)).status).toBe(404)
    })

    it('stopping sharing makes the link stop opening; a mini app not registered reports not ready', async () => {
      const off = hub.registerShare(handler)
      const info = await hub.shareTo('r-abc', { kind: 'garden', title: 'Vườn' })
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
