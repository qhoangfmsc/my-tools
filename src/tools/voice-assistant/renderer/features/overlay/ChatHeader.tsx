import { ArrowLeftRight, ChevronDown, Pencil, Plus, SlidersHorizontal } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Session } from '../../../shared/types'
import { SessionSetup } from '../sessions/SessionSetup'
import { LANGUAGES } from '../../../shared/languages'
import { IconButton } from '../../../../../core/renderer/components/ui/IconButton'
import { useVoice } from '../../store'

function Picker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative min-w-0 flex-1 cursor-pointer rounded-full px-3 py-1 hover:bg-white">
      <span className="block text-[10px] text-neutral-400">{label}</span>
      <span className="flex items-center gap-1 text-[13px] font-medium">
        <span className="truncate">{LANGUAGES.find((l) => l.code === value)?.label}</span>
        <ChevronDown size={13} className="shrink-0 text-neutral-400" />
      </span>
      <select aria-label={label} className="absolute inset-0 cursor-pointer opacity-0" value={value} onChange={(e) => onChange(e.target.value)}>
        {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  )
}

/** Click the name to rename: Enter or clicking outside saves, Esc cancels. */
function Title({ session }: { session: Session }) {
  const renameSession = useVoice((s) => s.renameSession)
  const [draft, setDraft] = useState<string | null>(null)
  const cancelled = useRef(false)
  const save = () => {
    const title = draft?.trim()
    setDraft(null)
    if (!cancelled.current && title && title !== session.title) void renameSession(session.id, title)
  }
  if (draft === null) {
    return (
      <button type="button" aria-label="Đổi tên cuộc trò chuyện" title="Bấm để đổi tên"
        className="group flex max-w-full cursor-pointer items-center gap-1.5 text-left"
        onClick={() => (cancelled.current = false, setDraft(session.title))}>
        <span className="truncate text-[13px] font-semibold">{session.title}</span>
        <Pencil size={11} className="shrink-0 text-neutral-400 opacity-0 group-hover:opacity-100" />
      </button>
    )
  }
  return (
    <input autoFocus aria-label="Tên cuộc trò chuyện" maxLength={120}
      className="block w-full rounded-md bg-mist px-1.5 text-[13px] font-semibold outline-none focus:ring-1 focus:ring-brand/50"
      value={draft} onChange={(e) => setDraft(e.target.value)} onFocus={(e) => e.target.select()} onBlur={save}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return
        // Do not let Esc propagate and hide the app.
        e.stopPropagation()
        cancelled.current = e.key === 'Escape'
        e.currentTarget.blur()
      }} />
  )
}

/** Conversation name, status and language pair. */
export function ChatHeader() {
  const { settings, updateSettings, recording, recordingSessionId, sessions, currentId, messages, pending, newSession } = useVoice()
  const [setupFor, setSetupFor] = useState<string | null>(null)
  const session = sessions.find((s) => s.id === currentId)
  const setupOpen = !!session && setupFor === session.id
  const thinking = messages.some((m) => m.status === 'pending' || m.status === 'streaming')
  const [dot, state] =
    thinking ? ['bg-brand animate-pulse', 'Đang soạn câu đáp…']
    : recording !== 'idle' && recordingSessionId !== currentId ? ['bg-amber-400', 'Đang nghe ở cuộc trò chuyện khác']
    : recording === 'recording' ? ['bg-red-500 animate-pulse', pending ? 'Đang chép lời…' : 'Đang nghe']
    : recording === 'processing' ? ['bg-sky-500 animate-pulse', 'Đang xử lý…']
    : ['bg-brand', 'Sẵn sàng']
  return (
    <div className="relative z-20 space-y-2 border-b border-black/5 p-3">
      <div className="drag flex items-center gap-2">
        <div className="min-w-0 flex-1 pl-1">
          {session ? <Title key={session.id} session={session} />
            : <p className="truncate text-[13px] font-semibold">Cuộc trò chuyện mới</p>}
          <p className="flex items-center gap-1.5 text-[11px] text-neutral-500"><span className={`size-1.5 rounded-full ${dot}`} />{state}</p>
        </div>
        {session && (
          <IconButton icon={SlidersHorizontal} side="bottom" align="right" size={16} active={setupOpen}
            tip={{ title: 'Bối cảnh cuộc trò chuyện', hint: session.context ? 'Xem hoặc sửa' : 'Cho AI biết bạn là ai, đang nói chuyện gì' }}
            onClick={() => setSetupFor(setupOpen ? null : session.id)} />
        )}
        <IconButton icon={Plus} side="bottom" align="right" size={17} tip={{ title: 'Cuộc trò chuyện mới' }} onClick={newSession} />
      </div>
      <div className="flex items-center gap-1 rounded-full bg-mist p-1">
        <Picker label="Ngôn ngữ nghe" value={settings.language} onChange={(language) => updateSettings({ language })} />
        <IconButton icon={ArrowLeftRight} side="bottom" size={14} className="ib-dark ib-mini"
          tip={{ title: 'Đảo ngôn ngữ', hint: 'Hai bên được phép giống nhau' }}
          onClick={() => updateSettings({ language: settings.outputLanguage, outputLanguage: settings.language })} />
        <Picker label="Ngôn ngữ gợi ý" value={settings.outputLanguage} onChange={(outputLanguage) => updateSettings({ outputLanguage })} />
      </div>
      {setupOpen && <SessionSetup key={session.id} />}
    </div>
  )
}
