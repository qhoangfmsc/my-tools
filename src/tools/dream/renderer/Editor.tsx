/** Bảng chỉnh nằm bên phải trang truyện: nhạc nền của cả truyện, rồi tới những gì riêng của khung đang xem. */
import { Clock, FolderOpen, Minus, Music, Play, Plus, Upload, Volume2, X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { applyMusic, defaultHold, fileId, fileRef, musicColor, musicName, SOUND_NAMES, segments, soundRefs } from '../shared/sound'
import { LIMITS, SOUNDS, type Dream, type Panel, type PanelAudio, type Sound, type SoundFile } from '../shared/types'
import { api } from './api'
import { saveMusic, Timeline } from './MusicDialog'
import { useDream } from './store'

const nameOf = (ref: string, files: SoundFile[]) => files.find((f) => f.id === fileId(ref))?.name ?? SOUND_NAMES[ref as Sound]

export interface Frame { panel: Panel; partId: string; page: number; pageAt: number; index: number }

function Card({ icon: Icon, title, note, children }: { icon: typeof Music; title: string; note: string; children: ReactNode }) {
  return (
    <section className="space-y-2 rounded-2xl bg-petal p-2.5">
      <header className="flex items-center gap-1.5">
        <Icon size={14} className="text-brand" />
        <b className="mr-auto">{title}</b>
        <span className="text-[10px] text-neutral-400">{note}</span>
      </header>
      {children}
    </section>
  )
}

export function Editor({ dream, frames, at, choices, jump, preview }: {
  dream: Dream; frames: Frame[]; at: number; choices: string[]; jump: (frame: number) => void; preview: (ref: string) => void
}) {
  const { settings, change, removeSound, addSound, setPicking } = useDream()
  const picker = useRef<HTMLInputElement>(null)
  const { files } = settings
  const { panel, partId, page, index } = frames[at]!
  const sounds = soundRefs(panel, files)
  const save = (patch: PanelAudio) => void change(() => api.audio.panel(dream.id, partId, page, index, { ...panel.audio, ...patch }))
  const add = (ref: string) => ref && !sounds.includes(ref) && save({ sounds: [...sounds, ref].slice(-LIMITS.panelSounds) })
  const hold = panel.audio?.hold
  const setHold = (value: number | undefined) => {
    const next = value && Math.min(LIMITS.holdMax, Math.max(LIMITS.holdMin, value))
    if (next !== hold) save({ hold: next })
  }
  const parts = segments(choices)
  return (
    <aside className="scroll w-[clamp(220px,28%,300px)] shrink-0 space-y-2 rounded-2xl bg-white p-2 text-[12px] text-ink">
      {!settings.sound && <p className="rounded-xl bg-amber-50 p-2 text-[11px] text-amber-700">Đang tắt tiếng. Bấm nút loa phía trên để nghe.</p>}

      <Card icon={Music} title="Nhạc nền" note="cả truyện">
        <Timeline choices={choices} at={at} onPick={jump} />
        <ul className="space-y-1">
          {parts.map(({ from, to, music }) => (
            <li key={from} className={`flex items-center gap-2 rounded-xl bg-white p-1.5 ${at >= from && at <= to ? 'ring-2 ring-brand/40' : ''}`}>
              <i className="size-2.5 shrink-0 rounded-full" style={{ background: musicColor(music, files) }} />
              <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" title="Đổi nhạc hoặc kéo lại đầu đuôi"
                onClick={() => (jump(from), setPicking({ from, to, music, was: { from, to } }))}>
                <b className="block truncate">{musicName(music, files)}</b>
                <span className="text-[10px] text-neutral-500">{from === to ? `Khung ${from + 1}` : `Khung ${from + 1} → ${to + 1}`} · bấm để sửa</span>
              </button>
              {music !== 'tu-dong' && <IconButton icon={X} size={12} className="ib-mini" align="right" tip={{ title: 'Bỏ đoạn này', hint: 'Về tự đổi theo cảnh' }}
                onClick={() => void change(() => saveMusic(dream.id, frames, applyMusic(choices, from, to, 'tu-dong')))} />}
            </li>
          ))}
        </ul>
        <button type="button" className="btn w-full" onClick={() => setPicking({ from: at, to: frames.length - 1, music: choices[at]! })}>
          <Plus size={14} />Chọn nhạc từ khung {at + 1}
        </button>
      </Card>

      <p className="px-1 pt-1 text-[11px] font-bold text-neutral-500">Riêng khung {at + 1}/{frames.length}</p>

      <Card icon={Clock} title="Thời gian dừng" note={hold ? 'tự chỉnh' : 'tự động'}>
        <div className="flex items-center gap-1.5">
          <IconButton icon={Minus} className="ib-mini" tip={{ title: 'Bớt nửa giây' }} onClick={() => setHold((hold ?? defaultHold(panel)) - 0.5)} />
          <input key={`${at}-${hold ?? ''}`} type="number" className="field min-w-0 flex-1 !py-1 text-center" min={LIMITS.holdMin} max={LIMITS.holdMax} step={0.5}
            aria-label="Số giây dừng" defaultValue={hold ?? ''} placeholder={String(defaultHold(panel))}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onBlur={(e) => setHold(Number(e.target.value) || undefined)} />
          <span className="text-neutral-500">giây</span>
          <IconButton icon={Plus} className="ib-mini" align="right" tip={{ title: 'Thêm nửa giây' }} onClick={() => setHold((hold ?? defaultHold(panel)) + 0.5)} />
        </div>
        {hold && <button type="button" className="cursor-pointer text-[11px] text-brand underline" onClick={() => setHold(undefined)}>Về tự động ({defaultHold(panel)} giây)</button>}
      </Card>

      <Card icon={Volume2} title="Tiếng động" note={panel.audio?.sounds ? 'tự chỉnh' : 'tự động'}>
        <div className="flex flex-wrap gap-1.5">
          {sounds.map((ref) => (
            <span key={ref} className="chip chip-on flex max-w-full items-center gap-1 !py-0.5">
              <button type="button" className="flex min-w-0 cursor-pointer items-center gap-1" title="Nghe thử" onClick={() => preview(ref)}>
                <Play size={10} /><span className="truncate">{nameOf(ref, files)}</span>
              </button>
              <button type="button" aria-label={`Bỏ tiếng ${nameOf(ref, files)}`} className="cursor-pointer" onClick={() => save({ sounds: sounds.filter((s) => s !== ref) })}><X size={11} /></button>
            </span>
          ))}
          {!sounds.length && <span className="text-neutral-400">Khung này im lặng.</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <select className="field min-w-0 flex-1 !py-1" value="" aria-label="Thêm tiếng" onChange={(e) => add(e.target.value)}>
            <option value="">+ Thêm tiếng…</option>
            {files.map((f) => <option key={f.id} value={fileRef(f.id)}>♪ {f.name}</option>)}
            {SOUNDS.map((sound) => <option key={sound} value={sound}>{SOUND_NAMES[sound]}</option>)}
          </select>
          <IconButton icon={Upload} className="ib-mini" align="right" tip={{ title: 'Thêm tiếng từ file trên máy' }} onClick={() => picker.current?.click()} />
          <input ref={picker} type="file" accept="audio/*" hidden onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            const ref = file && (await addSound(file))
            if (ref) add(ref)
          }} />
        </div>
        {panel.audio?.sounds && <button type="button" className="cursor-pointer text-[11px] text-brand underline" onClick={() => save({ sounds: undefined })}>Về tự động</button>}
      </Card>

      {!!files.length && (
        <details className="rounded-2xl bg-petal p-2.5">
          <summary className="flex cursor-pointer items-center gap-1.5"><FolderOpen size={14} className="text-brand" /><b>File của tôi ({files.length})</b></summary>
          <div className="mt-2 space-y-1">
            {files.map((f) => (
              <div key={f.id} className="flex items-center gap-1.5">
                <IconButton icon={Play} className="ib-mini" tip={{ title: 'Nghe thử' }} onClick={() => preview(fileRef(f.id))} />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <Delete compact label="Xóa file" onConfirm={() => void removeSound(f.id)} />
              </div>
            ))}
          </div>
        </details>
      )}
    </aside>
  )
}
