import { useEffect, useRef, useState } from 'react'
import appIcon from '../assets/app-icon.png'
import { batchMessages, chatNotices } from '../../shared/chat'
import { LAN_LIMITS, shareIdOf, type LanMessage } from '../../shared/lan'
import { unlockChime } from '../notice/chime'
import { useNotices } from '../notice/notices'
import { NoticeStack } from '../notice/NoticeStack'
import { Chat, CHAT_TAG } from './Chat'
import { Lost } from './Lost'
import { SharePage } from './SharePage'
import { BUTTON, INPUT } from './styles'
import { savedName, useRoom } from './useRoom'

function Notice({ title, children, action }: { title: string; children: string; action?: { label: string; run: () => void } }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-3 p-6 text-center">
      <img src={appIcon} width={72} height={72} alt="" />
      <h1 className="text-[22px] font-semibold">{title}</h1>
      <p className="max-w-80 text-neutral-500">{children}</p>
      {action && <button type="button" className={BUTTON} onClick={action.run}>{action.label}</button>}
    </main>
  )
}

function NameForm({ roomName, hostName, onEnter }: { roomName: string; hostName: string; onEnter: (name: string) => void }) {
  const [name, setName] = useState(savedName())
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-3 p-6 text-center">
      <img src={appIcon} width={72} height={72} alt="" />
      <h1 className="text-[22px] font-semibold">{roomName}</h1>
      <p className="max-w-80 text-neutral-500">{hostName} đang ở trong phòng này. Nhập tên để mọi người biết bạn là ai.</p>
      <form className="flex w-80 max-w-full flex-col gap-2.5" onSubmit={(e) => (e.preventDefault(), onEnter(name))}>
        <input className={INPUT} value={name} maxLength={LAN_LIMITS.name} placeholder="Tên của bạn" aria-label="Tên của bạn" autoComplete="nickname" enterKeyHint="go" onChange={(e) => setName(e.target.value)} />
        <button type="submit" className={BUTTON}>Vào phòng</button>
      </form>
    </main>
  )
}

/**
 * New messages from others slide down as notices (also on a shared item's page); a burst becomes "n new messages".
 * Tapping one on a shared item's page goes back to the chat.
 */
function useMessageNotices(onShare: boolean) {
  const batch = useRef<ReturnType<typeof batchMessages> | null>(null)
  useEffect(() => {
    unlockChime()
    const notices = batchMessages((messages) => {
      useNotices.getState().push(chatNotices(messages).map((n) => ({ title: n.title, body: n.body, tag: CHAT_TAG, open: onShare ? () => location.assign('/') : undefined })))
    })
    batch.current = notices
    return () => notices.dispose()
  }, [onShare])
  return (messages: LanMessage[]) => batch.current?.add(messages)
}

/** Two pages: the room chat (`/`) and a shared item (`/s/<id>`). Both require registering a name first. */
function Room() {
  const shareId = shareIdOf(location.pathname)
  const announce = useMessageNotices(Boolean(shareId))
  const { phase, chat, notice, clearNotice, device, enter, say, rename, retry } = useRoom(announce)

  if (phase.name === 'loading') return <Notice title="Our World">Đang kết nối…</Notice>
  if (phase.name === 'nohost') return <Notice title="Chưa có ai host" action={{ label: 'Thử lại', run: retry }}>Máy chủ Our World đang tắt, máy đang ngủ hoặc bạn không cùng mạng với máy đó. Trang sẽ tự vào khi máy chủ mở lại.</Notice>
  if (phase.name === 'noroom') return <Notice title="Chưa có phòng ở mạng này" action={{ label: 'Thử lại', run: retry }}>Máy chủ đang chạy nhưng chưa có phòng nào cho mạng bạn đang dùng.</Notice>
  if (phase.name === 'nokey') return <Notice title="Cần link mời">Hãy quét mã QR hoặc mở đúng link chủ phòng gửi (bấm nút chia sẻ phòng trên Our World).</Notice>
  if (phase.name === 'blocked') return <Notice title="Không vào được">Thiết bị này đã bị chủ phòng chặn.</Notice>
  if (phase.name === 'kicked') return <Notice title="Bạn đã được mời ra khỏi phòng" action={{ label: 'Vào lại', run: retry }}>Chủ phòng đã mời bạn ra. Bạn có thể vào lại nếu muốn.</Notice>
  if (phase.name === 'name') return <NameForm roomName={phase.room.name} hostName={phase.hostName} onEnter={(name) => void enter(name)} />
  if (shareId) return <SharePage id={shareId} device={device} onLost={retry} />
  if (!chat) return <Notice title="Our World">Đang kết nối…</Notice>
  return <Chat chat={chat} notice={notice} clearNotice={clearNotice} say={say} rename={rename} />
}

/** Does the shared item still exist? If not, show the lost page right away, without making the guest enter a name first. */
function ShareGate({ id }: { id: string }) {
  const [state, setState] = useState<'checking' | 'ok' | 'gone'>('checking')
  useEffect(() => {
    fetch(`/api/share/${id}/exists`, { cache: 'no-store' }).then((res) => setState(res.status === 404 ? 'gone' : 'ok'), () => setState('ok'))
  }, [id])
  if (state === 'gone') return <Lost title="Ơ, mục này đi đâu mất rồi">Chủ phòng có thể đã dừng chia sẻ hoặc xoá nó. Hỏi lại họ để xin link mới nhé.</Lost>
  return state === 'ok' ? <Room /> : <Notice title="Our World">Đang kết nối…</Notice>
}

/** Any address outside the two pages above shows the "lost" page. */
export function App() {
  const shareId = shareIdOf(location.pathname)
  const page = shareId ? <ShareGate id={shareId} /> : location.pathname === '/' ? <Room /> : <Lost />
  return (
    <>
      {page}
      <NoticeStack className="fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] mx-auto max-w-md" />
    </>
  )
}
