/** Pick an effect: each cell is a thumbnail of the greeting scene; click to preview, confirm to change. */
import { RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { EFFECTS, type Effect } from '../../shared/types'
import { useCore } from '../store'
import { SCENES } from './effects'
import { Flight } from './Flight'
import { GlobeLogo } from './GlobeLogo'
import { Scenery } from './Scenery'
import { Popup } from './ui/Popup'

/** The greeting scene is drawn at 300×168 then scaled to fit the cell width (`tan(atan2())` is the CSS way to divide two lengths). `data-still`: standing still, six animated scenes at once would be costly. */
function Thumbnail({ effect }: { effect: Effect }) {
  const scene = SCENES[effect]
  return (
    <span aria-hidden data-still className="@container pointer-events-none relative block aspect-[300/168] w-full overflow-hidden rounded-xl">
      <span className={`absolute top-0 left-0 block h-[168px] w-[300px] origin-top-left [transform:scale(tan(atan2(100cqw,300px)))] bg-linear-to-b ${scene.sky}`}>
        {scene.backdrop}
        <GlobeLogo size={84} happy={false} back={scene.back} front={scene.front} className="absolute bottom-6 left-8" />
      </span>
    </span>
  )
}

const Label = ({ children }: { children: string }) => <p className="mb-1 text-[11px] font-semibold text-neutral-500">{children}</p>

export function EffectPreview({ effect, onClose }: { effect: Effect; onClose: () => void }) {
  const { settings, updateSettings } = useCore()
  const [run, setRun] = useState(0)
  const current = settings.effect === effect
  // Flies to a real mini app to see exactly what using it looks like.
  const sample = rendererTools[0]!
  // Esc only closes the preview, it does not push straight back to the home page.
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [onClose])
  return (
    <Popup title={`Xem trước: ${SCENES[effect].label}`} onClose={onClose}>
      <Label>Khung chào ở trang chủ</Label>
      <div style={{ zoom: 0.7 }}><Scenery effect={effect} /></div>
      <div className="mt-3 flex items-center justify-between">
        <Label>Chuyển cảnh khi mở mini app</Label>
        <button type="button" onClick={() => setRun(run + 1)} className="mb-1 flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand">
          <RotateCw size={11} /> Xem lại
        </button>
      </div>
      <div className="relative isolate h-[220px] overflow-hidden rounded-[22px]">
        <Flight key={run} effect={effect} name={sample.info.name} icon={sample.icon} />
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className="btn btn-soft" onClick={onClose}>Huỷ</button>
        <button type="button" className="btn" disabled={current} onClick={() => void updateSettings({ effect }).then(onClose)}>
          {current ? 'Đang dùng' : 'Dùng hiệu ứng này'}
        </button>
      </div>
    </Popup>
  )
}

export function EffectPicker({ onPreview }: { onPreview: (effect: Effect) => void }) {
  const selected = useCore((s) => s.settings.effect)
  return (
    <div className="@container">
      <div className="grid grid-cols-3 gap-2 @lg:grid-cols-5">
        {EFFECTS.map((effect) => (
          <button key={effect} type="button" aria-pressed={selected === effect} onClick={() => onPreview(effect)}
            className={`min-w-0 cursor-pointer rounded-2xl border-2 bg-white p-1 text-center transition hover:-translate-y-0.5 ${selected === effect ? 'border-brand' : 'border-transparent'}`}>
            <Thumbnail effect={effect} />
            <span className={`mt-1 block text-[11px] font-semibold ${selected === effect ? 'text-brand' : ''}`}>
              {selected === effect && '✓ '}{SCENES[effect].label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
