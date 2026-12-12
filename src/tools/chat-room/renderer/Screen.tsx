import { Check, Pencil, Share2, Users, Wifi, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AppHeader } from '../../../core/renderer/components/AppHeader'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { Switch } from '../../../core/renderer/components/ui/Switch'
import { Tooltip } from '../../../core/renderer/components/ui/Tooltip'
import { useCore } from '../../../core/renderer/store'
import { chatRoom } from '../info'
import { api } from './api'
import { MembersPopup, SharePopup } from './Popups'
import { RoomPane } from './RoomPane'
import { useChatRoom } from './store'

/** In-place name editor: click the pencil to edit, Enter or the check mark to save, Esc to cancel. */
function EditableName({ value, label, onSave, className = '' }: { value: string; label: string; onSave: (name: string) => void; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  const save = () => {
    if (draft !== null && draft.trim() && draft.trim() !== value) onSave(draft.trim())
    setDraft(null)
  }
  return draft === null ? (
    <span className="flex min-w-0 items-center gap-1">
      <span className={`truncate ${className}`}>{value}</span>
      <button type="button" aria-label={label} title={label} className="shrink-0 cursor-pointer text-neutral-400 hover:text-ink" onClick={() => setDraft(value)}><Pencil size={13} /></button>
    </span>
  ) : (
    <span className="flex min-w-0 items-center gap-1">
      <input autoFocus aria-label={label} className="field min-w-0 flex-1 py-1 text-[13px]" value={draft} maxLength={24}
        onChange={(e) => setDraft(e.target.value)} onBlur={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save()
          if (e.key === 'Escape') {
            e.stopPropagation()
            setDraft(null)
          }
        }} />
      <button type="button" aria-label="Lưu" className="shrink-0 cursor-pointer text-leaf" onMouseDown={(e) => e.preventDefault()} onClick={save}><Check size={15} /></button>
    </span>
  )
}

/** The last notification click already acted on, so coming back to this screen later does not jump to that room again. */
let handledAt = 0

export function Screen() {
  const { status, current, switching, select, setRunning, act } = useChatRoom()
  const [popup, setPopup] = useState<'share' | 'members' | null>(null)
  // Clicking a message notification opens the room it came from.
  const opened = useCore((s) => s.opened)
  useEffect(() => {
    if (opened?.toolId !== chatRoom.id || opened.at === handledAt) return
    handledAt = opened.at
    void select(opened.detail)
  }, [opened, select])
  if (!status) return <><AppHeader tabs={[]} current="" onSelect={() => {}} /><div className="sheet p-4 text-[13px] text-neutral-500">Đang đọc…</div></>
  // If none is chosen (or the chosen room has vanished) take the first room, so there is always a place to edit the room name.
  const room = status.rooms.find((r) => r.id === current) ?? status.rooms[0]
  return (
    <>
      <AppHeader tabs={[]} current="" onSelect={() => {}} />
      <div className="sheet relative flex min-h-0 flex-col gap-3 p-3 text-[13px]">
        <section className="card flex flex-wrap items-center gap-x-5 gap-y-2 p-3">
          <label className="flex items-center gap-2 font-semibold">
            {status.running ? <Wifi size={15} className="text-leaf" /> : <WifiOff size={15} className="text-neutral-400" />}Mở phòng
            <Switch checked={status.running} label="Mở phòng cho thiết bị khác" onChange={(on) => void setRunning(on)} className={`switch ${switching ? 'opacity-50' : ''}`} />
          </label>
          <div className="flex items-center gap-1.5 text-neutral-500">Tên bạn: <EditableName value={status.hostName} label="Đổi tên của bạn" className="font-medium text-ink" onSave={(name) => void act(() => api.setHostName(name))} /></div>
          {status.rooms.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {status.rooms.map((r) => (
                <button key={r.id} type="button" onClick={() => void select(r.id)} className={`chip flex cursor-pointer items-center gap-1.5 ${r.id === current ? '!border-brand/40 bg-blush' : ''}`}>
                  <span aria-hidden className={`size-2 rounded-full ${r.online ? 'bg-leaf' : 'bg-neutral-300'}`} />{r.name}
                </button>
              ))}
            </div>
          )}
          {!room && <div className="text-neutral-400">Phòng: chưa có (cần kết nối mạng)</div>}
          {room && <div className="flex min-w-0 items-center gap-1.5 text-neutral-500">Phòng: <EditableName value={room.name} label="Đổi tên phòng" className="font-semibold text-ink" onSave={(name) => void act(() => api.renameRoom(room.id, name))} /></div>}
          {room && (
            <div className="ml-auto flex items-center gap-2">
              <Tooltip side="bottom" align="right" tip={{ title: `Trong phòng (${room.members.length})`, hint: 'Xem ai đang vào, mời ra hoặc chặn' }}>
                <button type="button" aria-label={`Trong phòng (${room.members.length})`} className="btn btn-soft" onClick={() => setPopup('members')}><Users size={14} />{room.members.length}</button>
              </Tooltip>
              <Tooltip side="bottom" align="right" tip={{ title: 'Chia sẻ phòng', hint: room.url ? 'Gửi lời mời, link và mã QR' : 'Máy đang không ở mạng này' }}>
                <button type="button" aria-label="Chia sẻ phòng" className="btn" disabled={!room.url} onClick={() => setPopup('share')}><Share2 size={14} /></button>
              </Tooltip>
              <Delete label="Xoá toàn bộ cuộc trò chuyện" onConfirm={() => void act(() => api.clearHistory(room.id))} />
            </div>
          )}
        </section>
        {status.error && <p className="px-1 text-[12px] text-rose-600">{status.error}</p>}
        {!status.running && !status.error && <p className="px-1 text-[12px] text-neutral-500">Đang tắt. Bật “Mở phòng” để điện thoại, iPad cùng mạng vào chat được.</p>}

        {room ? <RoomPane key={room.id} room={room} /> : <div className="card grid min-h-0 flex-1 place-items-center p-6 text-center text-neutral-500">{status.running ? 'Chưa thấy mạng nào. Kiểm tra Wi‑Fi rồi đợi một chút.' : 'Bật mở phòng để bắt đầu.'}</div>}
        {room && popup === 'share' && <SharePopup room={room} onClose={() => setPopup(null)} />}
        {room && popup === 'members' && <MembersPopup room={room} blocked={status.blocked} onClose={() => setPopup(null)} />}
      </div>
    </>
  )
}
