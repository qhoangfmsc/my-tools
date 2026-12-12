import { ArrowLeft, ImagePlus, Layers, Pause, Play, Plus, Share, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { modelLabel } from '../../../core/shared/models'
import { Action } from '../../../core/renderer/components/ui/Action'
import { LIMITS, MODELS, type Dream, type DreamMode, type Settings } from '../shared/types'
import { reportError } from '../../../core/renderer/store'
import { api } from './api'
import { Cover } from './Cover'
import { shrink } from './images'
import { PartCard } from './PartCard'
import { PlotEditor } from './PlotEditor'
import { ShareDialog } from './ShareDialog'
import { undrawn, useDream } from './store'
import { useSavedText } from './useSavedText'

const MODES: [DreamMode, string, string][] = [
  ['parts', 'Từng phần', 'Viết và vẽ từng phần một'],
  ['plot', 'Cốt truyện', 'Viết cả cốt truyện một lần, Claude chia thành từng phần']
]

export function DreamView({ dream, back }: { dream: Dream; back: boolean }) {
  const { settings, drawing, batch, select, read, change, saveSettings, drawAll, pauseAll } = useDream()
  const mode = dream.mode ?? 'parts'
  const left = dream.parts.filter(undrawn).length
  const picker = useRef<HTMLInputElement>(null)
  const first = dream.parts.find((p) => p.pages.length)
  const [sharing, setSharing] = useState(false)
  const [note, setNote, saveNote] = useSavedText(dream.note ?? '', (value) => change(() => api.dreams.note(dream.id, value)))
  return (
    <div className="sheet scroll min-h-0 space-y-2.5 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        {back && <IconButton icon={ArrowLeft} className="ib-plain" tip={{ title: 'Về danh sách' }} onClick={() => select(null)} />}
        <h1 className="mr-auto min-w-0 truncate">{dream.title}</h1>
        <IconButton icon={Share} className="bg-mist" align="right" side="bottom" disabled={!first} tip={{ title: 'Chia sẻ truyện', hint: 'Mời người trong cùng mạng vào đọc (chỉ xem)' }} onClick={() => setSharing(true)} />
        <IconButton icon={Play} className="ib-dark" align="right" side="bottom" disabled={!first} tip={{ title: 'Xem cả truyện' }} onClick={() => first && read(first.id)} />
      </div>
      {sharing && <ShareDialog dream={dream} onClose={() => setSharing(false)} />}
      <div className="flex items-stretch gap-3">
        <div className="flex shrink-0 flex-col gap-1">
          <span className="text-[12px] font-semibold">Ảnh bìa</span>
          <div className="group relative size-24">
            <button type="button" aria-label={dream.cover ? 'Đổi ảnh bìa' : 'Tải ảnh bìa lên'} title="Hiện trong danh sách và trang giới thiệu khi chia sẻ"
              className="relative block size-full cursor-pointer overflow-hidden rounded-xl border border-black/10" onClick={() => picker.current?.click()}>
              <Cover id={dream.cover} className="size-full !rounded-none" />
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                <ImagePlus size={18} />{dream.cover ? 'Đổi ảnh' : 'Tải ảnh lên'}
              </span>
            </button>
            {dream.cover && (
              <button type="button" aria-label="Bỏ ảnh bìa, dùng ảnh mặc định" title="Bỏ ảnh bìa, dùng ảnh mặc định"
                className="absolute -top-1.5 -right-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-white text-neutral-500 opacity-0 shadow transition-opacity group-hover:opacity-100 hover:text-ink"
                onClick={() => void change(() => api.dreams.cover(dream.id, null))}><X size={12} /></button>
            )}
          </div>
          <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) shrink(file, 640).then((data) => change(() => api.dreams.cover(dream.id, data)), reportError)
          }} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor="dream-note" className="text-[12px] font-semibold">Mô tả truyện</label>
          <textarea id="dream-note" className="field scroll min-h-24 w-full flex-1 resize-none select-text" maxLength={LIMITS.description}
            placeholder="Truyện này kể về… (hiện ở trang giới thiệu khi chia sẻ, không gửi cho người vẽ)" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => void saveNote()} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="mr-auto flex items-center gap-2 text-[11px] text-neutral-500">
          Người vẽ
          <select className="field !py-1" value={settings.model} onChange={(e) => void saveSettings({ model: e.target.value as Settings['model'] })}>
            {MODELS.map((model) => <option key={model} value={model}>{modelLabel(model)}</option>)}
          </select>
        </label>
        <span role="group" aria-label="Cách viết" className="flex gap-0.5 rounded-full bg-mist p-0.5">
          {MODES.map(([id, label, hint]) => (
            <button key={id} type="button" aria-pressed={mode === id} title={hint} onClick={() => mode !== id && void change(() => api.dreams.mode(dream.id, id))}
              className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium ${mode === id ? 'bg-white text-brand shadow-sm' : 'text-neutral-500 hover:text-ink'}`}>{label}</button>
          ))}
        </span>
      </div>
      {mode === 'plot' ? <PlotEditor key={dream.id} dream={dream} /> : <>
        {dream.parts.map((part, i) => <PartCard key={part.id} dream={dream} part={part} index={i} />)}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-soft mr-auto" disabled={dream.parts.length >= LIMITS.parts} onClick={() => void change(() => api.parts.add(dream.id))}><Plus size={15} />Thêm phần tiếp theo</button>
          {batch?.dreamId === dream.id ? (
            <button type="button" className="btn btn-soft" disabled={batch.stopping} title="Vẽ xong phần đang vẽ thì dừng; bấm “Vẽ từng phần” để vẽ tiếp" onClick={pauseAll}>
              <Pause size={14} />{batch.stopping ? 'Sẽ dừng sau phần này…' : 'Tạm dừng'}
            </button>
          ) : (
            <Action icon={Layers} disabled={!!drawing || !!batch || !left} onClick={() => void drawAll(dream.id)}>
              Vẽ từng phần{left > 0 && ` (${left})`}
            </Action>
          )}
        </div>
      </>}
    </div>
  )
}
