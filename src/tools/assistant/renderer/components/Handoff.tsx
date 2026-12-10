import { ExternalLink, FolderCheck, LoaderCircle, Smartphone, Square } from 'lucide-react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'
import { reportError } from '../../../../core/renderer/store'
import { api } from '../api'
import mark from '../assets/mark.svg'
import { useAssistant } from '../store'

/**
 * One Claude button for Claude Desktop. Installed: moves the open chat there (or just opens Claude Desktop when there is no chat
 * to move yet, or Claude is still answering). Not installed: greyed out and not clickable.
 */
function ToDesktop() {
  const installed = useAssistant((s) => s.desktop)
  const chat = useAssistant((s) => s.chats.find((c) => c.id === s.chatId))
  const busy = useAssistant((s) => !!s.chatId && s.busy.includes(s.chatId))
  const toDesktop = useAssistant((s) => s.toDesktop)
  const movable = !!chat?.resumable && !busy && !chat.remote
  const label = installed ? 'Chuyển sang Claude Desktop' : 'Chưa có Claude Desktop'
  return (
    <Tooltip side="bottom" align="right" tip={installed
      ? { title: label, hint: movable ? 'Mở cuộc này trong Claude Desktop để làm tiếp ở đó' : 'Mở Claude Desktop' }
      : { title: label }}>
      <button type="button" aria-label={label} disabled={!installed}
        className={`ib ib-mini ib-plain shadow-none ${installed ? '' : 'cursor-default opacity-45 grayscale'}`}
        onClick={() => void (movable ? toDesktop() : api.desktop.open().catch(reportError))}>
        <img src={mark} alt="" width={17} height={17} className="size-[17px]" />
      </button>
    </Tooltip>
  )
}

/** The top-bar buttons that take the open chat elsewhere: Claude Desktop, or Remote Control (claude.ai/code, phone). */
export function Handoff() {
  const chat = useAssistant((s) => s.chats.find((c) => c.id === s.chatId))
  const switching = useAssistant((s) => !!s.chatId && s.switching === s.chatId)
  const busy = useAssistant((s) => !!s.chatId && s.busy.includes(s.chatId))
  const setRemote = useAssistant((s) => s.setRemote)
  const ready = !!chat?.resumable && !busy
  const why = !chat?.resumable ? 'Gửi ít nhất một tin trước đã' : busy ? 'Đợi Claude trả lời xong' : undefined
  return (
    <>
      <ToDesktop />
      <IconButton icon={switching ? LoaderCircle : Smartphone} size={15} side="bottom" align="right"
        className={`ib-mini ib-plain shadow-none ${switching ? '[&_svg]:animate-spin' : ''}`}
        active={!!chat?.remote} disabled={switching || (!chat?.remote && !ready)}
        tip={chat?.remote
          ? { title: 'Dừng điều khiển từ xa', hint: 'Quay lại chat trong app' }
          : { title: 'Điều khiển từ xa', hint: why ?? 'Làm tiếp cuộc này trên claude.ai/code hoặc app Claude trên điện thoại' }}
        onClick={() => void setRemote(!chat?.remote)} />
    </>
  )
}

/** While the chat runs under Remote Control the app does not send: where to continue, and how to come back. */
export function RemoteBanner() {
  const remote = useAssistant((s) => s.chats.find((c) => c.id === s.chatId)?.remote)
  const setRemote = useAssistant((s) => s.setRemote)
  const ask = useAssistant((s) => (s.trustAsk?.chatId === s.chatId ? s.trustAsk : null))
  if (ask) return <TrustAsk folder={ask.folder} />
  if (!remote) return null
  return (
    <div role="status" className="mx-2 mt-2 flex shrink-0 items-center gap-2 rounded-2xl bg-leaf-soft px-3 py-2 text-[13px] text-leaf">
      <Smartphone size={16} className="shrink-0" />
      <p className="min-w-0 flex-1">
        <b className="font-semibold">Đang điều khiển từ xa.</b> Làm tiếp trên web hoặc app Claude trên điện thoại.
      </p>
      {remote.url && (
        <a href={remote.url} target="_blank" rel="noreferrer" className="chip flex shrink-0 items-center gap-1 !text-[12px]"><ExternalLink size={12} />Mở</a>
      )}
      <button type="button" className="chip flex shrink-0 items-center gap-1 !text-[12px]" onClick={() => void setRemote(false)}>
        <Square size={10} className="fill-current" />Dừng
      </button>
    </div>
  )
}

/** Remote Control only runs in a folder Claude Code trusts: trust it from here instead of the Terminal. */
function TrustAsk({ folder }: { folder: string }) {
  const answer = useAssistant((s) => s.answerTrust)
  return (
    <div role="alertdialog" aria-label="Tin cậy thư mục" className="mx-2 mt-2 shrink-0 space-y-2 rounded-2xl bg-amber-50 px-3 py-2.5 text-[13px] text-amber-950">
      <p className="flex items-start gap-2">
        <FolderCheck size={16} className="mt-0.5 shrink-0" />
        <span className="min-w-0">
          Điều khiển từ xa cần Claude Code tin cậy thư mục này. Tin cậy nghĩa là Claude được đọc cấu hình, chạy hook và lệnh của dự án trong đó.
          <span className="mt-1 block font-mono text-[11px] break-all opacity-75 select-text">{folder}</span>
        </span>
      </p>
      <div className="flex justify-end gap-1.5">
        <button type="button" className="chip !text-[12px]" onClick={() => void answer(false)}>Huỷ</button>
        <button type="button" className="chip chip-on !text-[12px]" onClick={() => void answer(true)}>Tin cậy và bật</button>
      </div>
    </div>
  )
}
