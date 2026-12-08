import { ArrowLeft, Play, Plus } from 'lucide-react'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { MODELS, type Dream, type Settings } from '../shared/types'
import { api } from './api'
import { PartCard } from './PartCard'
import { useDream } from './store'

const MODEL_NAMES: Record<Settings['model'], string> = { haiku: 'Haiku: nhanh, ít tốn, nét đơn giản', sonnet: 'Sonnet: cân bằng', opus: 'Opus: đẹp hơn, tốn hơn' }

export function DreamView({ dream, back }: { dream: Dream; back: boolean }) {
  const { settings, select, read, change, saveSettings } = useDream()
  const first = dream.parts.find((p) => p.pages.length)
  return (
    <div className="sheet scroll min-h-0 space-y-2.5 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        {back && <IconButton icon={ArrowLeft} className="ib-plain" tip={{ title: 'Về danh sách' }} onClick={() => select(null)} />}
        <h1 className="mr-auto min-w-0 truncate">{dream.title}</h1>
        <IconButton icon={Play} className="ib-dark" align="right" side="bottom" disabled={!first} tip={{ title: 'Xem cả truyện' }} onClick={() => first && read(first.id)} />
      </div>
      <label className="flex items-center gap-2 text-[11px] text-neutral-500">
        Người vẽ
        <select className="field !py-1" value={settings.model} onChange={(e) => void saveSettings({ model: e.target.value as Settings['model'] })}>
          {MODELS.map((model) => <option key={model} value={model}>{MODEL_NAMES[model]}</option>)}
        </select>
      </label>
      {dream.parts.map((part, i) => <PartCard key={part.id} dream={dream} part={part} index={i} />)}
      <button type="button" className="btn btn-soft" onClick={() => void change(() => api.parts.add(dream.id))}><Plus size={15} />Thêm phần tiếp theo</button>
    </div>
  )
}
