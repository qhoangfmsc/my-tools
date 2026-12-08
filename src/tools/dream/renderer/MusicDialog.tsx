/** Popup chọn nhạc nền: chọn bản nhạc, nghe thử, kéo hai đầu để chọn đoạn khung, xem trước kết quả rồi áp dụng. */
import { Pause, Play, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { core } from '../../../core/renderer/api'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { reportError } from '../../../core/renderer/store'
import { LAYOUTS } from '../shared/layouts'
import { applyMusic, fileRef, markersOf, musicColor, musicName, segments } from '../shared/sound'
import { MOODS, type Dream, type Mood, type Page, type Role } from '../shared/types'
import { api } from './api'
import { ComicPage } from './ComicPage'
import type { Frame } from './Editor'
import { Soundscape } from './soundscape'
import { useDream } from './store'

export const saveMusic = (dreamId: string, frames: Frame[], choices: string[]) =>
  api.audio.music(dreamId, markersOf(choices).map(([at, music]) => {
    const { partId, page, index } = frames[at]!
    return { partId, page, index, music }
  }))

/** Thanh cả truyện chia màu theo từng đoạn nhạc; bấm vào đâu thì tới khung đó. */
export function Timeline({ choices, at, onPick }: { choices: string[]; at?: number; onPick?: (frame: number) => void }) {
  const files = useDream((s) => s.settings.files)
  return (
    <div className="relative flex h-3 overflow-hidden rounded-full">
      {segments(choices).map(({ from, to, music }) => (
        <button key={from} type="button" disabled={!onPick} aria-label={`${musicName(music, files)}, khung ${from + 1} đến ${to + 1}`}
          title={`${musicName(music, files)}: khung ${from + 1} → ${to + 1}`} onClick={() => onPick?.(from)}
          className="h-full cursor-pointer border-r border-white last:border-0 disabled:cursor-default"
          style={{ flexGrow: to - from + 1, flexBasis: 0, background: musicColor(music, files) }} />
      ))}
      {at !== undefined && <i className="pointer-events-none absolute top-0 h-full w-0.5 bg-ink" style={{ left: `${((at + 0.5) / choices.length) * 100}%` }} />}
    </div>
  )
}

type PageView = { page: Page; cast?: Role[]; key: string }

/**
 * Phát thử bản nhạc đang chọn trong popup. Dùng bộ phát riêng nên nghe được cả khi truyện đang tắt tiếng,
 * và tắt theo popup.
 */
function usePreview(ref: string) {
  const player = useRef<Soundscape | null>(null)
  useEffect(() => {
    const scape = new Soundscape(new AudioContext(), api.files.read, reportError)
    player.current = scape
    const off = core.onEvent((event) => event.type === 'window' && scape.pause(!event.shown))
    return () => {
      off()
      scape.close(0.1)
      player.current = null
    }
  }, [])
  useEffect(() => player.current?.setMusic(ref, true), [ref])
}

/** Hình của khung ở một đầu đoạn, để khỏi phải nhớ khung số mấy là cảnh nào. */
function End({ label, value, min, max, pages, frames, onChange }: {
  label: string; value: number; min: number; max: number; pages: PageView[]; frames: Frame[]; onChange: (value: number) => void
}) {
  const frame = frames[value]!
  const { page, cast, key } = pages[frame.pageAt]!
  const slot = LAYOUTS[page.layout]?.slots[frame.index] ?? LAYOUTS.mot!.slots[0]!
  return (
    <figure className="min-w-0 flex-1 space-y-1">
      <div className="grid h-32 place-items-center overflow-hidden rounded-xl bg-mist">
        {/* Đúng tỉ lệ của khung (h-32 = 128px), nếu không sẽ lộ cả khung bên cạnh. */}
        <div style={{ aspectRatio: `${slot.w} / ${slot.h}`, width: `min(100%, ${(128 * slot.w) / slot.h}px)` }}>
          <ComicPage key={value} id={`m-${label}-${key}-${frame.index}`} page={page} cast={cast} crop={slot} className="dm-still h-full w-full overflow-hidden" />
        </div>
      </div>
      <figcaption className="flex items-center justify-center gap-1.5">
        {label} khung
        <input type="number" aria-label={`${label} khung`} className="field w-16 !rounded-lg !px-1 !py-0.5 text-center" min={min + 1} max={max + 1} value={value + 1}
          onChange={(e) => e.target.value && onChange(Math.min(max, Math.max(min, Math.round(Number(e.target.value)) - 1)))} />
      </figcaption>
    </figure>
  )
}

export function MusicDialog({ dream, pages, frames, choices, moods }: { dream: Dream; pages: PageView[]; frames: Frame[]; choices: string[]; moods: Mood[] }) {
  const { picking, setPicking, change, addSound, settings } = useDream()
  const input = useRef<HTMLInputElement>(null)
  const [on, setOn] = useState(true)
  // "Tự đổi theo cảnh" thì nghe thử nhạc của khung bắt đầu.
  const heard = !picking ? 'tat' : picking.music === 'tu-dong' ? moods[Math.min(picking.from, moods.length - 1)]! : picking.music
  usePreview(on ? heard : 'tat')
  if (!picking) return null
  const { files } = settings
  const last = frames.length - 1
  const from = Math.min(picking.from, last)
  const to = Math.min(picking.to, last)
  // Sửa đoạn có sẵn mà thu ngắn lại thì phần thừa về tự động, không giữ nhạc cũ.
  const base = picking.was ? applyMusic(choices, picking.was.from, picking.was.to, 'tu-dong') : choices
  const result = applyMusic(base, from, to, picking.music)
  const setFrom = (value: number) => setPicking({ ...picking, from: Math.min(value, to) })
  const setTo = (value: number) => setPicking({ ...picking, to: Math.max(value, from) })
  const option = (ref: string) => (
    <button key={ref} type="button" aria-pressed={picking.music === ref} onClick={() => (setOn(true), setPicking({ ...picking, music: ref }))}
      className={`chip flex max-w-full items-center gap-1.5 !text-[12px] ${picking.music === ref ? 'chip-on !border-brand' : ''}`}>
      <i className="size-2.5 shrink-0 rounded-full" style={{ background: musicColor(ref, files) }} />
      <span className="truncate">{musicName(ref, files)}</span>
    </button>
  )
  return (
    <Popup title="Nhạc nền" width="max-w-[520px]" onClose={() => setPicking(null)}>
      <div className="space-y-3 text-[12px] text-ink">
        <section className="space-y-1.5">
          <b>1. Chọn nhạc</b> <span className="text-[11px] text-neutral-500">bấm vào bản nào là nghe thử bản đó</span>
          <div className="flex flex-wrap gap-1.5">
            {MOODS.map(option)}
            {files.map((f) => option(fileRef(f.id)))}
            {option('tat')}
            {option('tu-dong')}
            <button type="button" className="chip flex items-center gap-1.5 border-dashed !text-[12px]" onClick={() => input.current?.click()}><Upload size={12} />Tải nhạc của tôi</button>
            <input ref={input} type="file" accept="audio/*" hidden onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              const ref = file && (await addSound(file))
              if (ref) {
                setOn(true)
                setPicking({ ...picking, music: ref })
              }
            }} />
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-petal p-1.5">
            <IconButton icon={on && heard !== 'tat' ? Pause : Play} className="ib-mini" disabled={heard === 'tat'}
              tip={{ title: on ? 'Dừng nghe thử' : 'Nghe thử' }} onClick={() => setOn(!on)} />
            <span className="min-w-0 flex-1 truncate">
              {heard === 'tat' ? 'Đoạn này sẽ không có nhạc' : (
                <>
                  {on ? 'Đang nghe thử: ' : 'Nghe thử: '}<b>{musicName(heard, files)}</b>
                  {picking.music === 'tu-dong' && ' (nhạc của khung bắt đầu)'}
                </>
              )}
            </span>
          </div>
        </section>

        <section className="space-y-2">
          <b>2. Phát ở đoạn nào</b> <span className="text-[11px] text-neutral-500">kéo hai nút tròn; nhạc hết sớm thì tự lặp</span>
          <div className="flex gap-2">
            <End label="Từ" value={from} min={0} max={to} pages={pages} frames={frames} onChange={setFrom} />
            <End label="Đến" value={to} min={from} max={last} pages={pages} frames={frames} onChange={setTo} />
          </div>
          <div className="dm-range" style={{ '--from': from / Math.max(1, last), '--to': to / Math.max(1, last), '--color': musicColor(picking.music, files) } as React.CSSProperties}>
            <input type="range" aria-label="Khung bắt đầu" min={0} max={last} value={from} onChange={(e) => setFrom(Number(e.target.value))}
              // Hai nút chụm ở cuối thì nút đầu phải nằm trên, không thì kéo ra không được.
              style={{ zIndex: from > last / 2 ? 2 : 1 }} />
            <input type="range" aria-label="Khung kết thúc" min={0} max={last} value={to} onChange={(e) => setTo(Number(e.target.value))} style={{ zIndex: 1 }} />
          </div>
        </section>

        <section className="space-y-1">
          <span className="text-[11px] text-neutral-500">Cả truyện sau khi áp dụng:</span>
          <Timeline choices={result} />
          <p className="text-[11px] text-neutral-600">{segments(result).map((s) => `${s.from === s.to ? s.from + 1 : `${s.from + 1}–${s.to + 1}`}: ${musicName(s.music, files)}`).join(' · ')}</p>
        </section>

        <div className="flex justify-end gap-2">
          <button type="button" className="chip !px-4" onClick={() => setPicking(null)}>Hủy</button>
          <button type="button" className="btn" onClick={() => {
            setPicking(null)
            void change(() => saveMusic(dream.id, frames, result))
          }}>Áp dụng</button>
        </div>
      </div>
    </Popup>
  )
}
