/** The adjustment panel to the right of the story page: background music and colour for the whole story, then what is specific to the frame being viewed. */
import { ChevronLeft, Clock, FolderOpen, MessageCircle, Minus, Music, PaintBucket, Play, Plus, Settings, Upload, Volume2, X } from 'lucide-react'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { DEFAULT_PAPER, paperName } from '../shared/paper'
import { applyRange, segments } from '../shared/ranges'
import { fileId, fileRef, holdOf, musicColor, musicName, SOUND_NAMES, soundRefs } from '../shared/sound'
import { LIMITS, type Dream, type Panel, type PanelAudio, type Sound, type SoundFile } from '../shared/types'
import { api } from './api'
import { saveMusic } from './MusicDialog'
import { Section } from './Section'
import { SoundPicker } from './SoundPicker'
import { savePaper } from './PaperDialog'
import { Timeline, type Legend } from './RangeDialog'
import { TextCard } from './TextCard'
import { useDream, type Draft } from './store'

const nameOf = (ref: string, files: SoundFile[]) => files.find((f) => f.id === fileId(ref))?.name ?? SOUND_NAMES[ref as Sound]

export interface Frame { panel: Panel; partId: string; page: number; pageAt: number; index: number }

function Card({ icon, title, children }: { icon: typeof Music; title: string; children: ReactNode }) {
  return <Section id={title} icon={icon} title={title}>{children}</Section>
}

/** Segments currently applied across the whole story: click to edit, remove, or add a new segment from the frame being viewed. */
function Ranges({ kind, choices, at, name, color, fallback, editTip, clearHint, addLabel, jump, clear }: Legend & {
  kind: Draft['kind']; choices: string[]; at: number; fallback: string; editTip: string; clearHint: string; addLabel: string
  jump: (frame: number) => void; clear: (result: string[]) => void
}) {
  const setPicking = useDream((s) => s.setPicking)
  return (
    <>
      <Timeline choices={choices} name={name} color={color} at={at} onPick={jump} />
      <ul className="space-y-1">
        {segments(choices).map(({ from, to, value }) => (
          <li key={from} className={`flex items-center gap-2 rounded-xl bg-white p-1.5 ${at >= from && at <= to ? 'ring-2 ring-brand/40' : ''}`}>
            <i className="size-2.5 shrink-0 rounded-full ring-1 ring-black/20" style={{ background: color(value) }} />
            <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" title={editTip}
              onClick={() => (jump(from), setPicking({ kind, from, to, value, was: { from, to } }))}>
              <b className="block truncate">{name(value)}</b>
              <span className="text-[10px] text-neutral-500">{from === to ? `Khung ${from + 1}` : `Khung ${from + 1} → ${to + 1}`} · bấm để sửa</span>
            </button>
            {value !== fallback && <IconButton icon={X} size={12} className="ib-mini" align="right" tip={{ title: 'Bỏ đoạn này', hint: clearHint }}
              onClick={() => clear(applyRange(choices, from, to, fallback))} />}
          </li>
        ))}
      </ul>
      <button type="button" className="btn w-full" onClick={() => setPicking({ kind, from: at, to: choices.length - 1, value: choices[at]! })}>
        <Plus size={14} />{addLabel} từ khung {at + 1}
      </button>
    </>
  )
}

/** The adjustment groups: text, background music, background colour, sound and pause time. */
const TABS = [['general', 'Chung: màu nền, thời gian dừng', Settings], ['sound', 'Âm thanh: nhạc nền, tiếng động', Music], ['chat', 'Hội thoại: lời dẫn, thoại, chữ tượng thanh', MessageCircle]] as const
type Tab = (typeof TABS)[number][0]

export function Editor({ dream, frames, at, choices, papers, jump, preview }: {
  dream: Dream; frames: Frame[]; at: number; choices: string[]; papers: string[]; jump: (frame: number) => void; preview: (ref: string) => void
}) {
  const { settings, change, removeSound, addSound } = useDream()
  const picker = useRef<HTMLInputElement>(null)
  const [tab, setTab] = useState<Tab>('general')
  // The "Add sound" button while its floating list is open.
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const closePicker = useCallback(() => setAnchor(null), [])
  const { files } = settings
  const { panel, partId, page, index } = frames[at]!
  const sounds = soundRefs(panel, files)
  const save = (patch: PanelAudio) => void change(() => api.audio.panel(dream.id, partId, page, index, { ...panel.audio, ...patch }))
  const add = (ref: string) => ref && !sounds.includes(ref) && save({ sounds: [...sounds, ref].slice(-LIMITS.panelSounds) })
  const hold = panel.audio?.hold
  // Default: computed from the amount of text; only the last frame of a page pauses longer to take in the whole page.
  const normal = holdOf(panel.audio?.hold ? { ...panel, audio: { ...panel.audio, hold: undefined } } : panel, frames[at + 1]?.pageAt !== frames[at]!.pageAt)
  const setHold = (value: number | undefined) => {
    const next = value && Math.min(LIMITS.holdMax, Math.max(LIMITS.holdMin, value))
    if (next !== hold) save({ hold: next })
  }
  return (
    <aside className="flex min-h-0 w-[clamp(220px,28%,300px)] shrink-0 flex-col gap-2 rounded-2xl bg-white p-2 text-[12px] text-ink">
      <div role="tablist" aria-label="Chỉnh khung truyện" className="flex shrink-0 gap-1 rounded-2xl bg-mist p-1">
        {TABS.map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} aria-label={label} title={label} onClick={() => setTab(id)}
            className={`flex flex-1 cursor-pointer items-center justify-center rounded-xl py-1.5 ${tab === id ? 'bg-white text-brand shadow-sm' : 'text-neutral-500 hover:text-ink'}`}>
            <Icon size={16} />
          </button>
        ))}
      </div>
      <div className="scroll min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
      {tab === 'general' && <>
        <Card icon={PaintBucket} title="Màu nền">
          <Ranges kind="paper" choices={papers} at={at} fallback={DEFAULT_PAPER} name={paperName} color={(value) => value}
            editTip="Đổi màu hoặc kéo lại đầu đuôi" clearHint="Về nền trắng" addLabel="Chọn nền" jump={jump}
            clear={(result) => void change(() => savePaper(dream.id, frames, result))} />
        </Card>


      <Card icon={Clock} title="Thời gian dừng frame">
        <div className="flex items-center gap-1.5">
          <IconButton icon={Minus} className="ib-mini" tip={{ title: 'Bớt nửa giây' }} onClick={() => setHold((hold ?? normal) - 0.5)} />
          <input key={`${at}-${hold ?? ''}`} type="number" className="field min-w-0 flex-1 !py-1 text-center" min={LIMITS.holdMin} max={LIMITS.holdMax} step={0.5}
            aria-label="Số giây dừng" defaultValue={hold ?? ''} placeholder={String(normal)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onBlur={(e) => setHold(Number(e.target.value) || undefined)} />
          <span className="text-neutral-500">giây</span>
          <IconButton icon={Plus} className="ib-mini" align="right" tip={{ title: 'Thêm nửa giây' }} onClick={() => setHold((hold ?? normal) + 0.5)} />
        </div>
        {hold && <button type="button" className="cursor-pointer text-[11px] text-brand underline" onClick={() => setHold(undefined)}>Về mặc định ({normal} giây)</button>}
      </Card>
      </>}

      {tab === 'chat' && <TextCard key={`${partId}-${page}-${index}`} panel={panel} roles={dream.parts.find((p) => p.id === partId)?.looks ?? []}
        write={(text) => change(() => api.text.panel(dream.id, partId, page, index, text))} />}

      {tab === 'sound' && <>
      {!settings.sound && <p className="rounded-xl bg-amber-50 p-2 text-[11px] text-amber-700">Đang tắt tiếng. Bấm nút loa phía trên để nghe.</p>}

      <Card icon={Music} title="Nhạc nền">
        <Ranges kind="music" choices={choices} at={at} fallback="auto" name={(ref) => musicName(ref, files)} color={(ref) => musicColor(ref, files)}
          editTip="Đổi nhạc hoặc kéo lại đầu đuôi" clearHint="Về tự đổi theo cảnh" addLabel="Chọn nhạc" jump={jump}
          clear={(result) => void change(() => saveMusic(dream.id, frames, result))} />
      </Card>

      <Card icon={Volume2} title="Tiếng động">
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
          <button type="button" aria-expanded={!!anchor} className="btn min-w-0 flex-1 !py-1" onClick={(e) => setAnchor(anchor ? null : e.currentTarget)}>
            <ChevronLeft size={13} /><span className="truncate">Thêm tiếng</span>
          </button>
          {anchor && <SoundPicker anchor={anchor} files={files} chosen={sounds} full={sounds.length >= LIMITS.panelSounds} preview={preview} close={closePicker}
            toggle={(ref) => (sounds.includes(ref) ? save({ sounds: sounds.filter((s) => s !== ref) }) : add(ref))} />}
          <IconButton icon={Upload} className="ib-mini" align="right" tip={{ title: 'Thêm tiếng từ file trên máy' }} onClick={() => picker.current?.click()} />
          <input ref={picker} type="file" accept="audio/*" hidden onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            const ref = file && (await addSound(file, 'effect'))
            if (ref) add(ref)
          }} />
        </div>
        {panel.audio?.sounds && <button type="button" className="cursor-pointer text-[11px] text-brand underline" onClick={() => save({ sounds: undefined })}>Về tự động</button>}
      </Card>

      {!!files.length && (
        <Section id="my-files" icon={FolderOpen} title={`File của tôi (${files.length})`}>
          {files.map((f) => (
            <div key={f.id} className="flex items-center gap-1.5">
              <IconButton icon={Play} className="ib-mini" tip={{ title: 'Nghe thử' }} onClick={() => preview(fileRef(f.id))} />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <Delete compact label="Xóa file" onConfirm={() => void removeSound(f.id)} />
            </div>
          ))}
        </Section>
      )}
      </>}
      </div>
    </aside>
  )
}
