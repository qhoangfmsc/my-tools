import { useCallback, useEffect, useRef, useState } from 'react'
import type { LanMember, LanMessage, LanRoom } from '../../shared/lan'
import { LAN_LIMITS } from '../../shared/lan'

/** Trang đang ở bước nào. */
export type Phase =
  | { name: 'loading' }
  /** Không nối được máy chủ: Our Globe trên máy host đang tắt, máy ngủ, hoặc không cùng mạng. */
  | { name: 'nohost' }
  /** Máy chủ trả lời nhưng không có phòng nào cho mạng này. */
  | { name: 'noroom' }
  | { name: 'blocked' }
  | { name: 'kicked' }
  /** Hỏi tên trước khi vào phòng. */
  | { name: 'name'; room: LanRoom; hostName: string }
  | { name: 'chat' }

export interface Chat {
  room: LanRoom
  me: { id: string; name: string }
  members: LanMember[]
  messages: LanMessage[]
  /** Dòng chat đang thông. */
  online: boolean
}

const DEVICE_KEY = 'og-device'
const NAME_KEY = 'og-name'
/** Cờ trong phiên: đã vào phòng này rồi thì tải lại trang không hỏi tên nữa. */
const joinedKey = (roomId: string) => `og-in-${roomId}`

/** Mã thiết bị tự sinh một lần. Trang http thường không có crypto.randomUUID nên dùng getRandomValues. */
function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export const savedName = () => localStorage.getItem(NAME_KEY) ?? ''

export function mergeMessages(a: LanMessage[], b: LanMessage[]): LanMessage[] {
  const byId = new Map<number, LanMessage>()
  for (const message of [...a, ...b]) byId.set(message.id, message)
  return [...byId.values()].sort((x, y) => x.id - y.id).slice(-LAN_LIMITS.history)
}

const post = (path: string, body: object) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

/**
 * Trạng thái và thao tác của trang web: vào phòng, nhận tin theo thời gian thực, nhắn, đổi tên.
 * `streaming` tắt (trang chia sẻ) thì chỉ đăng ký tên rồi coi như đã vào, không mở dòng chat.
 */
export function useRoom(streaming = true) {
  const [phase, setPhase] = useState<Phase>({ name: 'loading' })
  const [chat, setChat] = useState<Chat | null>(null)
  const [notice, setNotice] = useState('')
  const source = useRef<EventSource | null>(null)
  const device = useRef(deviceId())
  const roomId = useRef<string | null>(null)

  const close = () => {
    source.current?.close()
    source.current = null
  }

  const open = useCallback(() => {
    close()
    const stream = new EventSource(`/api/stream?device=${device.current}`)
    source.current = stream
    const read = <T,>(event: Event) => JSON.parse((event as MessageEvent<string>).data) as T
    stream.addEventListener('hello', (event) => {
      const hello = read<Omit<Chat, 'online'>>(event)
      roomId.current = hello.room.id
      setChat((previous) => ({ ...hello, messages: mergeMessages(previous?.room.id === hello.room.id ? previous.messages : [], hello.messages), online: true }))
      setPhase({ name: 'chat' })
    })
    stream.addEventListener('message', (event) => setChat((c) => (c ? { ...c, messages: mergeMessages(c.messages, [read<LanMessage>(event)]) } : c)))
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
      // Trình duyệt tự nối lại khi mạng chập chờn; chỉ khi bị từ chối hẳn (CLOSED) mới phải vào lại từ đầu.
      if (stream.readyState === EventSource.CLOSED) void start()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Gửi tên lên máy chủ rồi mở dòng chat. */
  const enter = useCallback(async (name: string) => {
    try {
      const res = await post('/api/join', { device: device.current, name })
      if (res.status === 403) return setPhase({ name: 'blocked' })
      if (!res.ok) return setPhase({ name: 'nohost' })
      const { room, me } = (await res.json()) as { room: LanRoom; me: { name: string } }
      localStorage.setItem(NAME_KEY, me.name)
      sessionStorage.setItem(joinedKey(room.id), '1')
      if (streaming) open()
      else setPhase({ name: 'chat' })
    } catch {
      setPhase({ name: 'nohost' })
    }
  }, [open, streaming])

  /** Hỏi máy chủ xem có phòng không, rồi hoặc vào thẳng (đã vào trong phiên này) hoặc hỏi tên. */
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
    // Điện thoại khoá màn hình rồi mở lại: dòng chat có thể đã chết mà không báo, nên nối lại và tải bù tin.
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

  // Không có ai host: cứ vài giây thử lại, host bật lên là tự vào.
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
