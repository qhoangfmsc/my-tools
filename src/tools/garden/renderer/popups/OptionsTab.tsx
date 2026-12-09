/** The "Options" shelf: notifications, smoothness, background music, macOS widget guide. */
import type { ReactNode } from 'react'
import { Switch } from '../../../../core/renderer/components/ui/Switch'
import { FPS_CHOICES } from '../../shared/options'
import { TRACKS } from '../Music'
import { useGarden } from '../store'
import { MacWidgetGuide } from './MacWidgetGuide'

const Card = ({ children }: { children: ReactNode }) => <div className="mb-2 rounded-2xl bg-white px-3 py-2.5 text-[12px] shadow-sm">{children}</div>

function SwitchRow({ title, hint, checked, onChange }: { title: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span>
        <span className="block font-bold">{title}</span>
        {hint && <span className="block text-[11px] text-neutral-400">{hint}</span>}
      </span>
      <Switch className="garden-switch" checked={checked} onChange={onChange} />
    </label>
  )
}

export function OptionsTab() {
  const { options, change } = useGarden()
  const track = TRACKS.some((t) => t.name === options.track) ? options.track : ''
  return (
    <>
      <Card>
        <SwitchRow title="Thông báo" hint="Nhắc tưới cây, ghé thăm, điểm danh" checked={options.notify} onChange={(notify) => void change({ notify })} />
      </Card>
      <Card>
        <p className="font-bold">Độ mượt (FPS)</p>
        <div className="my-1.5 grid grid-cols-3 gap-1">
          {FPS_CHOICES.map((fps) => (
            <button key={fps} type="button" aria-pressed={options.fps === fps} className={`chip justify-center ${options.fps === fps ? 'chip-on' : ''}`} onClick={() => void change({ fps })}>{fps}</button>
          ))}
        </div>
        <p className="text-[11px] text-neutral-400">Càng cao càng mượt và càng tốn máy. Xem ở ngăn “Máy”.</p>
      </Card>
      <Card>
        <SwitchRow title="Nhạc nền" hint={TRACKS.length ? undefined : 'Chưa có bài nhạc nào'} checked={options.music && TRACKS.length > 0} onChange={(music) => void change({ music })} />
        {TRACKS.length > 1 && (
          <select aria-label="Bài nhạc" className="field mt-2 w-full" value={track} onChange={(e) => void change({ track: e.target.value })}>
            <option value="">Tất cả bài</option>
            {TRACKS.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
          </select>
        )}
        {TRACKS.length > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <span aria-hidden>{options.volume ? '🔊' : '🔇'}</span>
            <input type="range" aria-label="Âm lượng nhạc nền" min={0} max={1} step={0.05} value={options.volume} className="min-w-0 flex-1 cursor-pointer accent-leaf"
              onChange={(e) => void change({ volume: Number(e.target.value) })} />
            <span className="w-9 text-right font-bold tabular-nums">{Math.round(options.volume * 100)}%</span>
          </div>
        )}
      </Card>
      <MacWidgetGuide />
    </>
  )
}
