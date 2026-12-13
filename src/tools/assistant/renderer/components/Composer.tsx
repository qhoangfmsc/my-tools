import { ArrowUp, Code2, Hand, Square, X, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'
import { reportError } from '../../../../core/renderer/store'
import { CLAUDE_MODELS } from '../../../../core/shared/models'
import { rendererTools } from '../../../renderer'
import { baseName } from '../../shared/rules'
import { api } from '../api'
import { isPicture, toPicture } from '../pictures'
import { draftOf, useAssistant } from '../store'
import { ComposerOptions } from './ComposerOptions'
import { ContextMeter, QueueList, SlashMenu, useSlashMatches } from './ComposerExtras'
import { ZoomablePicture } from './SentPicture'

/** Choosing what Claude may edit in Our World's own source: nothing (look things up only), the whole app, or one mini app. */
function FocusPicker() {
  const focus = useAssistant((s) => s.chats.find((c) => c.id === s.chatId)?.focus ?? s.newFocus)
  const project = useAssistant((s) => s.project)
  const setFocus = useAssistant((s) => s.setFocus)
  if (!project) return null
  return (
    <Tooltip side="top" align="left" tip={{ title: 'Sửa app nào', hint: 'Chỉ tra cứu, hoặc chọn Our World, một mini app để Claude sửa code và giao diện ngay tại đây' }}>
      <label className={`flex items-center gap-1 rounded-full py-1 pr-1 pl-2 text-[12px] font-medium ${focus ? 'bg-leaf-soft text-leaf' : 'bg-mist text-neutral-600'}`}>
        <Code2 size={13} className="shrink-0" />
        <select aria-label="Sửa app nào" value={focus} onChange={(e) => void setFocus(e.target.value)}
          className="max-w-[130px] cursor-pointer truncate bg-transparent outline-none">
          <option value="">Chỉ tra cứu</option>
          <option value="app">Our World</option>
          {rendererTools.map((t) => <option key={t.info.id} value={t.info.id}>{t.info.name}</option>)}
        </select>
      </label>
    </Tooltip>
  )
}

/** Auto: Claude works from start to end without asking. Manual: every edit, command or tool use waits for the user's yes. */
function ModeButton() {
  const auto = useAssistant((s) => s.settings.fullAccess)
  const updateSettings = useAssistant((s) => s.updateSettings)
  const Icon = auto ? Zap : Hand
  return (
    <Tooltip side="top" align="right" tip={auto
      ? { title: 'Auto', hint: 'Claude tự làm từ đầu tới cuối, không hỏi. Bấm để chuyển sang Manual' }
      : { title: 'Manual', hint: 'Mỗi lần sửa file, chạy lệnh đều chờ bạn cho phép. Bấm để chuyển sang Auto' }}>
      <button type="button" aria-label={auto ? 'Đang Auto, chuyển sang Manual' : 'Đang Manual, chuyển sang Auto'} aria-pressed={auto}
        onClick={() => void updateSettings({ fullAccess: !auto })}
        className={`flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 text-[12px] font-medium transition-colors ${auto ? 'bg-leaf-soft text-leaf' : 'bg-mist text-neutral-600 hover:text-ink'}`}>
        <Icon size={13} className="shrink-0" />{auto ? 'Auto' : 'Manual'}
      </button>
    </Tooltip>
  )
}

/**
 * The message box: text, pictures and files (paste, drop or the clip button), model, tools, send or stop. Typing `/` opens the
 * command list; sending while Claude answers queues the message for when it is done.
 */
export function Composer({ autoFocus }: { autoFocus?: boolean }) {
  const draft = useAssistant(draftOf)
  const chatId = useAssistant((s) => s.chatId)
  const busy = useAssistant((s) => !!s.chatId && s.busy.includes(s.chatId))
  const model = useAssistant((s) => s.chats.find((c) => c.id === s.chatId)?.model ?? s.settings.model)
  const remote = useAssistant((s) => !!s.chats.find((c) => c.id === s.chatId)?.remote)
  const coding = useAssistant((s) => !!(s.chats.find((c) => c.id === s.chatId)?.focus ?? s.newFocus))
  const { setDraft, send, stop, setModel } = useAssistant()
  const [dragging, setDragging] = useState(false)
  const matches = useSlashMatches(draft.text)
  const [pick, setPick] = useState(0)
  const [closed, setClosed] = useState('')
  const menu = matches.length > 0 && closed !== draft.text ? matches : null
  const box = useRef<HTMLTextAreaElement>(null)
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) box.current?.focus()
  }, [chatId, autoFocus])

  const attach = async (files: File[]) => {
    try {
      const pictures = await Promise.all(files.filter(isPicture).map(toPicture))
      const paths = files.filter((f) => !isPicture(f)).map((f) => api.pathOf(f)).filter(Boolean)
      const current = draftOf(useAssistant.getState())
      setDraft({ pictures: [...current.pictures, ...pictures].slice(0, 10), files: [...new Set([...current.files, ...paths])].slice(0, 20) })
    } catch (error) {
      reportError(error)
    }
  }
  const empty = !draft.text.trim() && !draft.pictures.length && !draft.files.length
  const choose = (name: string) => {
    setDraft({ text: `/${name} ` })
    setPick(0)
    box.current?.focus()
  }

  return (
    <div className={`relative m-2 mt-0 shrink-0 rounded-[20px] border bg-white shadow-[0_4px_16px_rgb(0_0_0/0.06)] transition ${dragging ? 'border-brand ring-2 ring-brand/20' : 'border-black/10'}`}
      onDragOver={(e) => (e.preventDefault(), setDragging(true))} onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        void attach([...e.dataTransfer.files])
      }}>
      {menu && <SlashMenu matches={menu} index={Math.min(pick, menu.length - 1)} onPick={(c) => choose(c.name)} />}
      <QueueList />
      {(draft.pictures.length > 0 || draft.files.length > 0) && (
        <div className="flex flex-wrap gap-1.5 px-3 pt-2.5">
          {draft.pictures.map((p, i) => (
            <span key={i} className="group relative">
              <ZoomablePicture thumb={p.thumb} alt="Ảnh đính kèm" className="size-12 rounded-lg border border-black/10 object-cover"
                load={() => Promise.resolve(p.view ? `data:image/jpeg;base64,${p.view}` : `data:${p.mediaType};base64,${p.data}`)} />
              <button type="button" aria-label="Bỏ ảnh" onClick={() => setDraft({ pictures: draft.pictures.filter((_, j) => j !== i) })}
                className="absolute -top-1.5 -right-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-ink text-white"><X size={11} /></button>
            </span>
          ))}
          {draft.files.map((path) => (
            <span key={path} title={path} className="flex max-w-[200px] items-center gap-1 rounded-full bg-blush py-1 pr-1 pl-2.5 text-[11px] text-brand">
              <span className="truncate">{baseName(path)}</span>
              <button type="button" aria-label="Bỏ file" onClick={() => setDraft({ files: draft.files.filter((f) => f !== path) })}
                className="grid size-4 cursor-pointer place-items-center rounded-full hover:bg-white"><X size={11} /></button>
            </span>
          ))}
        </div>
      )}
      <textarea ref={box} rows={2} value={draft.text} disabled={remote} placeholder={remote ? 'Đang điều khiển từ xa, dừng để chat tiếp ở đây' : coding ? 'Muốn sửa gì? Ví dụ: đổi màu nút Gửi sang xanh lá' : 'Hỏi Claude… (kéo thả ảnh, file vào đây)'}
        className="scroll block max-h-48 min-h-[56px] w-full resize-none bg-transparent px-3.5 pt-3 text-[14px] outline-none field-sizing-content select-text"
        onChange={(e) => {
          setDraft({ text: e.target.value })
          setPick(0)
        }}
        onPaste={(e) => {
          const files = [...e.clipboardData.files]
          if (!files.length) return
          e.preventDefault()
          void attach(files)
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (menu) {
            const at = Math.min(pick, menu.length - 1)
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              return setPick((at + (e.key === 'ArrowDown' ? 1 : -1) + menu.length) % menu.length)
            }
            if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), setClosed(draft.text))
            // Enter on a name typed in full sends it; otherwise Enter or Tab completes the highlighted one.
            if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && `/${menu[at]!.name}` !== draft.text.trim())) {
              e.preventDefault()
              return choose(menu[at]!.name)
            }
          }
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            if (!remote) void send()
          }
        }} />
      <div className="flex items-center gap-1 px-2 pb-2">
        <input ref={picker} type="file" multiple hidden onChange={(e) => {
          void attach([...(e.target.files ?? [])])
          e.target.value = ''
        }} />
        <FocusPicker />
        <select aria-label="Mô hình" value={model} onChange={(e) => void setModel(e.target.value)}
          className="cursor-pointer rounded-full bg-mist px-2 py-1 text-[12px] font-medium text-neutral-600 outline-none hover:text-ink">
          {CLAUDE_MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <ComposerOptions onAttach={() => picker.current?.click()} />
        <span className="flex-1" />
        <ContextMeter />
        <ModeButton />
        {busy && (
          <IconButton icon={Square} size={13} className="ib-mini ib-dark [&_svg]:fill-current" side="top" align="right" tip={{ title: 'Dừng', hint: 'Dừng câu trả lời đang viết; tin đang chờ quay về ô nhập' }} onClick={() => void stop()} />
        )}
        {(!busy || !empty) && (
          <IconButton icon={ArrowUp} size={16} className="ib-mini ib-dark" side="top" align="right" disabled={empty || remote}
            tip={busy ? { title: 'Gửi sau', hint: 'Claude đang làm: tin này chờ tới lượt, gửi khi Claude xong', keys: 'Enter' } : { title: 'Gửi', keys: 'Enter' }}
            onClick={() => void send()} />
        )}
      </div>
    </div>
  )
}
