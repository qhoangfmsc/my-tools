import { useCallback, useEffect, useRef, useState } from 'react'
import { mergeMessages } from '../../shared/chat'
import type { LanMember, LanMessage, LanRoom } from '../../shared/lan'

/** Which step the page is at. */
export type Phase =
  | { name: 'loading' }
  /** Cannot reach the server: Our World on the host machine is off, asleep, or on another network. */
  | { name: 'nohost' }
  /** The server answered but has no room for this network. */
  | { name: 'noroom' }
  | { name: 'blocked' }
  /** A new device that did not come through the host's invite link or QR code. */
  | { name: 'nokey' }
  | { name: 'kicked' }
  /** Asks for a name before entering the room. */
  | { name: 'name'; room: LanRoom; hostName: string }
  | { name: 'chat' }

export interface Chat {
  room: LanRoom
  me: { id: string; name: string }
  members: LanMember[]
  messages: LanMessage[]
  /** The chat stream is flowing. */
  online: boolean
}

const DEVICE_KEY = 'og-device'
const NAME_KEY = 'og-name'
const INVITE_KEY = 'og-key'
/** Flag within the session: having already joined this room, reloading the page does not ask for a name again. */
const joinedKey = (roomId: string) => `og-in-${roomId}`

/** Device id generated once. A plain http page has no crypto.randomUUID so getRandomValues is used. */
function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export const savedName = () => localStorage.getItem(NAME_KEY) ?? ''

/** The secret in the invite link (`?k=…`), remembered for the other pages of this room. */
function inviteKey(): string {
  const given = new URLSearchParams(location.search).get('k')
  if (given) localStorage.setItem(INVITE_KEY, given)
  return given ?? localStorage.getItem(INVITE_KEY) ?? ''
}

const post = (path: string, body: object) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

/**
 * State and actions of the web page: join a room, receive messages in real time, post, rename.
 * `onIncoming` receives messages from others that are new to this page: live ones, and those missed while disconnected
 * (the history on first entering the room is not counted).
 */
export function useRoom(onIncoming: (messages: LanMessage[]) => void) {
  const [phase, setPhase] = useState<Phase>({ name: 'loading' })
  const [chat, setChat] = useState<Chat | null>(null)
  const [notice, setNotice] = useState('')
  const source = useRef<EventSource | null>(null)
  const device = useRef(deviceId())
  const key = useRef(inviteKey())
  const roomId = useRef<string | null>(null)
  const incoming = useRef(onIncoming)
  incoming.current = onIncoming
  /** Ids of messages this page already has, and the viewer's own id; null before the first hello of the room. */
  const known = useRef<{ ids: Set<number>; me: string } | null>(null)

  const close = () => {
    source.current?.close()
    source.current = null
  }

  const open = useCallback(() => {
    close()
    const stream = new EventSource(`/api/stream?device=${device.current}`)
    source.current = stream
    const read = <T,>(event: Event) => JSON.parse((event as MessageEvent<string>).data) as T
    const learn = (messages: LanMessage[], announce: boolean) => {
      const seen = known.current
      if (!seen) return
      const fresh = messages.filter((m) => !seen.ids.has(m.id))
      for (const m of fresh) seen.ids.add(m.id)
      if (announce) incoming.current(fresh.filter((m) => m.from !== seen.me))
    }
    stream.addEventListener('hello', (event) => {
      const hello = read<Omit<Chat, 'online'>>(event)
      // Reconnecting to the same room announces what was missed; a first entry (or another room) only remembers the history.
      const again = known.current !== null && roomId.current === hello.room.id
      if (!again) known.current = { ids: new Set(), me: hello.me.id }
      known.current!.me = hello.me.id
      learn(hello.messages, again)
      roomId.current = hello.room.id
      setChat((previous) => ({ ...hello, messages: mergeMessages(previous?.room.id === hello.room.id ? previous.messages : [], hello.messages), online: true }))
      setPhase({ name: 'chat' })
    })
    stream.addEventListener('message', (event) => {
      const message = read<LanMessage>(event)
      learn([message], true)
      setChat((c) => (c ? { ...c, messages: mergeMessages(c.messages, [message]) } : c))
    })
    stream.addEventListener('cleared', () => {
      // Forget the old ids as well, so nothing counts as missed or new.
      if (known.current) known.current.ids.clear()
      setChat((c) => (c ? { ...c, messages: [] } : c))
    })
    stream.addEventListener('members', (event) => setChat((c) => (c ? { ...c, members: read<LanMember[]>(event) } : c)))
    stream.addEventListener('room', (event) => setChat((c) => (c ? { ...c, room: read<LanRoom>(event) } : c)))
    stream.addEventListener('kicked', () => {
      close()
      if (roomId.current) sessionStorage.removeItem(joinedKey(roomId.current))
      setPhase({ name: 'kicked' })
    })
    stream.onopen = () => setChat((c) => (c ? { ...c, online: true } : c))
    stream.onerror = () => {
      setChat((c) => (c ? { ...c, online: false } : c))
      // The browser reconnects by itself when the network flickers; only when outright rejected (CLOSED) must it rejoin from the start.
      if (stream.readyState === EventSource.CLOSED) void start()
    }
     
  }, [])

  /** Sends the name to the server then opens the chat stream. */
  const enter = useCallback(async (name: string) => {
    try {
      const res = await post('/api/join', { device: device.current, name, key: key.current })
      if (res.status === 401) return setPhase({ name: 'nokey' })
      if (res.status === 403) return setPhase({ name: 'blocked' })
      if (!res.ok) return setPhase({ name: 'nohost' })
      const { room, me } = (await res.json()) as { room: LanRoom; me: { name: string } }
      localStorage.setItem(NAME_KEY, me.name)
      sessionStorage.setItem(joinedKey(room.id), '1')
      open()
    } catch {
      setPhase({ name: 'nohost' })
    }
  }, [open])

  /** Asks the server whether the room exists, then either joins directly (already joined in this session) or asks for a name. */
  const start = useCallback(async () => {
    try {
      const res = await fetch('/api/info', { cache: 'no-store' })
      if (res.status === 404) return setPhase({ name: 'noroom' })
      if (!res.ok) return setPhase({ name: 'nohost' })
      const info = (await res.json()) as { room: LanRoom; hostName: string }
      if (sessionStorage.getItem(joinedKey(info.room.id)) && savedName()) await enter(savedName())
      else setPhase({ name: 'name', room: info.room, hostName: info.hostName })
    } catch {
      setPhase({ name: 'nohost' })
    }
  }, [enter])

  useEffect(() => {
    void start()
    // A phone locks its screen then reopens: the chat stream may have died silently, so reconnect and fetch missed messages.
    const wake = () => {
      if (document.visibilityState === 'visible' && roomId.current && source.current?.readyState !== EventSource.OPEN) open()
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    return () => {
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      close()
    }
  }, [start, open])

  // Nobody is hosting: retry every few seconds, and when the host comes on it joins by itself.
  useEffect(() => {
    if (phase.name !== 'nohost' && phase.name !== 'noroom') return
    const timer = setInterval(() => void start(), 4000)
    return () => clearInterval(timer)
  }, [phase.name, start])

  const say = useCallback(async (text: string): Promise<boolean> => {
    try {
      const res = await post('/api/say', { device: device.current, text })
      if (res.status === 429) setNotice('Gửi chậm lại một chút nhé.')
      else if (res.status === 409 || res.status === 401) {
        setNotice('Đang nối lại, thử gửi lại sau giây lát.')
        open()
      } else if (!res.ok) setNotice('Chưa gửi được.')
      else return true
    } catch {
      setNotice('Mất kết nối với máy chủ.')
    }
    return false
  }, [open])

  const rename = useCallback(async (name: string) => {
    try {
      const res = await post('/api/rename', { device: device.current, name })
      if (!res.ok) return
      const { me } = (await res.json()) as { me: { id: string; name: string } }
      localStorage.setItem(NAME_KEY, me.name)
      setChat((c) => (c ? { ...c, me } : c))
    } catch {
      setNotice('Chưa đổi được tên.')
    }
  }, [])

  return { phase, chat, notice, device: device.current, clearNotice: () => setNotice(''), enter, say, rename, retry: () => void start() }
}
