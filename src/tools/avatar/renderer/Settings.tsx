import { Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { faceLabel, ordered } from '../shared/demo'
import { AUTO_KEY, BACKGROUNDS, EFFECTS, EXPRESSIONS, MAX_RULES, type Effect, type Expression, type Rule } from '../shared/types'
import { keys } from './keys'
import { limits, meterPosition } from './mouth'
import { Fold } from './Fold'
import { useAvatar } from './store'

/** Checkerboard: the familiar symbol of a transparent background. */
export const CHECKER = 'repeating-conic-gradient(#d4d4d8 0 25%, #fff 0 50%) 0 0 / 14px 14px'
const TALK = '#479fd8'
const COLORS = ['#d97706', '#2563eb', '#9333ea', '#0d9488', '#65a30d', '#475569']

/** Volume bar with marks: crossing a mark makes the character react to that mark. */
function Meter({ level, marks }: { level: { current: number }; marks: { at: number; color: string; label: string }[] }) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setValue(level.current), 80)
    return () => clearInterval(timer)
  }, [])
  const position = meterPosition(value)
  const reached = marks.filter((m) => position > m.at).at(-1)
  return (
    <div className="relative h-3 overflow-hidden rounded-full bg-white">
      <div className="h-full bg-neutral-300" style={{ width: `${position}%`, background: reached?.color }} />
      {marks.map((m, i) => <div key={i} title={m.label} className="absolute inset-y-0 w-0.5" style={{ left: `${m.at}%`, background: m.color }} />)}
    </div>
  )
}

function Slider({ label, value, min = 0, max = 100, step = 1, shown, color, onChange }: {
  label: string; value: number; min?: number; max?: number; step?: number; shown?: string; color?: string; onChange: (v: number) => void
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="flex w-24 shrink-0 items-center gap-1.5">{color && <i className="size-2 rounded-full" style={{ background: color }} />}{label}</span>
      <input type="range" aria-label={label} className="min-w-0 flex-1 accent-brand" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span className="w-9 shrink-0 text-right text-[11px] text-neutral-500">{shown ?? value}</span>
    </label>
  )
}

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <select aria-label={label} className="field min-w-0 flex-1 py-1 text-[12px]" value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  )
}

export function MicPanel({ level }: { level: { current: number } }) {
  const { settings, update } = useAvatar()
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  useEffect(() => {
    const list = () => void navigator.mediaDevices.enumerateDevices().then((all) => setMics(all.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default')))
    list()
    navigator.mediaDevices.addEventListener('devicechange', list)
    return () => navigator.mediaDevices.removeEventListener('devicechange', list)
  }, [])
  const { talk, steps } = limits(settings.sensitivity, settings.rules)
  return (
    <Fold id="mic" title="Micro">
      <select aria-label="Micro" className="field w-full text-[12px]" value={settings.deviceId} onChange={(e) => update({ deviceId: e.target.value })}>
        <option value="">Mặc định của máy</option>
        {mics.map((m) => <option key={m.deviceId} value={m.deviceId}>{m.label || 'Micro'}</option>)}
      </select>
      <Meter level={level} marks={[
        { at: meterPosition(talk), color: TALK, label: 'Bắt đầu nói' },
        ...(settings.auto ? steps.map((s, i) => ({ at: meterPosition(s.limit), color: COLORS[i]!, label: faceLabel(s.rule.face) })) : [])
      ]} />
      <Slider label="Độ nhạy" color={TALK} value={settings.sensitivity} onChange={(sensitivity) => update({ sensitivity })} />
    </Fold>
  )
}

export function ReactionPanel() {
  const { settings, update } = useAvatar()
  // Display order stays unchanged while dragging; the colour follows the mark's rank.
  const rank = ordered(settings.rules).map((r) => r.id)
  const change = (id: string, patch: Partial<Rule>) => update({ rules: settings.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
  const add = () => {
    const top = Math.max(30, ...settings.rules.map((r) => r.at))
    update({ rules: [...settings.rules, { id: crypto.randomUUID(), at: Math.min(100, top + 8), face: 'angry', effect: 'shake' }] })
  }
  return (
    <Fold id="reactions" title="Đổi trạng thái">
      <div className="flex gap-1 rounded-full bg-white p-1">
        {([[false, 'Chỉ chọn tay'], [true, 'Tự đổi theo ngưỡng']] as const).map(([auto, label]) => (
          <button key={label} type="button" aria-pressed={settings.auto === auto} onClick={() => update({ auto })}
            className={`flex-1 cursor-pointer rounded-full px-2 py-1.5 text-[12px] font-medium ${settings.auto === auto ? 'bg-brand text-white' : 'text-neutral-500'}`}>{label}</button>
        ))}
      </div>
      <p className="text-[11px] text-neutral-500">Bật tắt nhanh khi nhân vật đang ở ngoài màn hình: {keys(AUTO_KEY)}</p>
      {settings.auto && (
        <>
          {settings.rules.map((rule) => (
            <div key={rule.id} data-rule className="space-y-1.5 rounded-2xl bg-white p-2.5">
              <Slider label={`Mốc ${rank.indexOf(rule.id) + 1}`} color={COLORS[rank.indexOf(rule.id)]} value={rule.at} onChange={(at) => change(rule.id, { at })} />
              <div className="flex items-center gap-1.5">
                <Select<Expression> label="Biểu cảm của mốc" value={rule.face} options={EXPRESSIONS} onChange={(face) => change(rule.id, { face })} />
                <Select<Effect> label="Chuyển động của mốc" value={rule.effect} options={EFFECTS} onChange={(effect) => change(rule.id, { effect })} />
                <button type="button" aria-label="Xóa mốc" title="Xóa mốc" className="cursor-pointer p-1 text-neutral-400 hover:text-rose-600" onClick={() => update({ rules: settings.rules.filter((r) => r.id !== rule.id) })}><X size={15} /></button>
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-soft" disabled={settings.rules.length >= MAX_RULES} onClick={add}><Plus size={14} />Thêm mốc</button>
          <Slider label="Giữ mặt" min={200} max={5000} step={100} value={settings.linger} shown={`${(settings.linger / 1000).toFixed(1)}s`} onChange={(linger) => update({ linger })} />
          <div className="flex items-center gap-1.5">
            <span className="w-24 shrink-0">Khi im lặng</span>
            <select aria-label="Im lặng bao lâu thì đổi" className="field min-w-0 flex-1 py-1 text-[12px]" value={settings.idleAfter} onChange={(e) => update({ idleAfter: Number(e.target.value) })}>
              <option value={0}>Không đổi</option>
              {[5, 10, 20, 30, 60].map((n) => <option key={n} value={n}>Quá {n} giây</option>)}
            </select>
            {settings.idleAfter > 0 && <Select<Expression> label="Biểu cảm khi im lặng" value={settings.idleFace} options={EXPRESSIONS} onChange={(idleFace) => update({ idleFace })} />}
          </div>
        </>
      )}
    </Fold>
  )
}

export function LookPanel() {
  const { settings, update } = useAvatar()
  return (
    <Fold id="look" title="Khung hình">
      <Slider label="Cỡ nhân vật" min={60} max={140} value={settings.scale} shown={`${settings.scale}%`} onChange={(scale) => update({ scale })} />
      <div className="flex flex-wrap items-center gap-2"><span className="w-24">Nền</span>
        {BACKGROUNDS.map((b) => (
          <button key={b.id} type="button" aria-label={b.label} title={b.label} aria-pressed={settings.background === b.id}
            className={`size-7 cursor-pointer rounded-full border border-black/10 ${settings.background === b.id ? 'ring-2 ring-brand ring-offset-2' : ''}`}
            style={{ background: b.id === 'none' ? CHECKER : b.color }} onClick={() => update({ background: b.id })} />
        ))}
      </div>
      <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="size-4 accent-brand" checked={settings.onTop} onChange={(e) => update({ onTop: e.target.checked })} />Nhân vật luôn nổi trên các cửa sổ khác</label>
      {settings.background === 'none' && <p className="text-[11px] leading-relaxed text-neutral-500">Chỉ còn mình nhân vật trên màn hình, kéo đặt đâu cũng được. Nếu đưa vào OBS mà phía sau bị đen thì đặt thêm một ảnh nền bên dưới, hoặc dùng nền xanh lá kèm bộ lọc Chroma Key.</p>}
    </Fold>
  )
}
