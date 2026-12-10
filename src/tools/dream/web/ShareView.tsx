/** Slideshow of the story for guests (phone, iPad…): tap the right half to advance, the left half to go back, or wait for it to run itself. */
import { ArrowLeft, ChevronLeft, ChevronRight, CircleHelp, Headphones, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import appIcon from '../../../core/renderer/assets/app-icon.png'
import defaultCover from '../renderer/assets/default-cover.jpg'
import type { ShareViewProps } from '../../../core/renderer/web/shareTypes'
import { ComicPage } from '../renderer/ComicPage'
import { Soundscape } from '../renderer/soundscape'
import { holdOf, moodTrack, musicChoices, musicTrack, soundRefs } from '../shared/sound'
import type { DreamShareView } from '../shared/share'

/** Where the first three blurred pages hover around and behind the cover (outer wrapper: place and tilt; inner: the hover motion). */
const HOVER_SPOTS = [
  { place: 'left-0 top-3 -rotate-12', delay: '0s' },
  { place: 'right-0 top-0 rotate-12', delay: '-1.7s' },
  { place: 'bottom-0 left-1/2 -translate-x-1/2 rotate-3', delay: '-3.4s' }
]

/** Intro page before reading, all on one screen without scrolling: cover with a few blurred pages hovering behind it, title, description, sound choice. Tapping here is also when the browser allows sound. */
function Intro({ data, onStart }: { data: DreamShareView; onStart: (sound: boolean) => void }) {
  return (
    <div className="flex h-dvh flex-col items-center gap-3 overflow-hidden bg-[#12162a] px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white">
      <a href="/" className="flex items-center gap-1.5 self-start text-[14px] text-white/70"><ArrowLeft size={16} /><img src={appIcon} alt="" width={22} height={22} />Our Globe</a>
      <div className="flex min-h-0 w-full max-w-md flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="relative h-52 w-full max-w-72 shrink-0">
          {data.pages.slice(0, 3).map((p, i) => (
            <div key={p.key} aria-hidden className={`absolute w-20 ${HOVER_SPOTS[i]!.place}`}>
              <div className="dm-hover-page" style={{ animationDelay: HOVER_SPOTS[i]!.delay }}>
                <div className="dm-still aspect-[3/4] overflow-hidden rounded-xl opacity-60 blur-[2px]"><ComicPage id={`i-${p.key}`} page={p.page} cast={p.cast} className="size-full" /></div>
              </div>
            </div>
          ))}
          <img src={data.cover ?? defaultCover} alt="" className="absolute top-1/2 left-1/2 z-10 aspect-square w-36 -translate-1/2 rounded-3xl bg-white object-cover shadow-[0_12px_40px_rgb(0_0_0/0.5)]" />
        </div>
        <div className="flex min-h-0 flex-col">
          <h1 className="line-clamp-2 text-[22px] leading-tight font-semibold break-words">{data.title}</h1>
          {data.description && <p className="mt-2 min-h-0 overflow-hidden text-[15px] leading-relaxed whitespace-pre-line text-white/85">{data.description}</p>}
        </div>
      </div>
      <div className="w-full max-w-md shrink-0 space-y-2">
        <p className="flex items-center justify-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-[14px] text-white/80"><Headphones size={18} className="shrink-0" />Bật âm thanh và đeo tai nghe để trải nghiệm tốt nhất.</p>
        <button type="button" className="btn w-full py-3.5 text-[16px]" onClick={() => onStart(true)}><Volume2 size={18} />Bật âm thanh và xem truyện</button>
        <button type="button" className="w-full cursor-pointer py-2 text-[14px] text-white/50 underline-offset-4 hover:underline" onClick={() => onStart(false)}>Xem truyện không có âm thanh</button>
      </div>
    </div>
  )
}

function Hint({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-black/70 p-6" role="dialog" aria-label="Hướng dẫn đọc truyện">
      <div className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 text-ink">
        <h2 className="text-center text-[18px] font-semibold">Cách đọc truyện</h2>
        <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-black/10 text-center text-[14px]">
          <p className="border-r border-black/10 bg-blush px-2 py-5"><b className="block text-[22px]">←</b>Chạm nửa trái<br />để <b>lùi lại</b></p>
          <p className="bg-leaf-soft px-2 py-5"><b className="block text-[22px]">→</b>Chạm nửa phải<br />để <b>xem tiếp</b></p>
        </div>
        <p className="text-center text-[13px] text-neutral-500">Truyện cũng tự chạy sang khung kế tiếp sau vài giây, bạn cứ ngồi xem. Chạm khi muốn đi nhanh hơn.</p>
        <button type="button" className="btn w-full py-3 text-[16px]" onClick={onClose}>Bắt đầu đọc</button>
      </div>
    </div>
  )
}

export function DreamShare({ view, title, readFile }: ShareViewProps) {
  const data = view as DreamShareView
  const { pages } = data
  const frames = useMemo(() => pages.flatMap((p, pageAt) => p.page.panels.map((panel, index) => ({ panel, pageAt, index }))), [pages])
  const [stage, setStage] = useState<'intro' | 'reading'>('intro')
  const [at, setAt] = useState({ page: 0, reveal: 1 })
  const [hint, setHint] = useState(false)
  const [sound, setSound] = useState(false)
  const scape = useRef<Soundscape | null>(null)
  const current = pages[at.page]
  const total = current?.page.panels.length ?? 0
  const last = at.page === pages.length - 1 && at.reveal >= total
  const frame = Math.max(0, frames.findIndex((f) => f.pageAt === at.page && f.index === at.reveal - 1))
  const music = useMemo(() => musicTrack(musicChoices(frames.map((f) => f.panel), data.music, data.files), moodTrack(pages.map((p) => p.page)).flat()), [frames, pages, data.music, data.files])

  // Must be called during a user tap: phone browsers only allow sound after a tap.
  const turnOn = useCallback(() => {
    if (!scape.current) {
      const Audio = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Audio) return false
      const context = new Audio()
      void context.resume()
      scape.current = new Soundscape(context, readFile, () => {})
    }
    scape.current.pause(false)
    setSound(true)
    return true
  }, [])
  const turnOff = useCallback(() => {
    scape.current?.pause(true)
    setSound(false)
  }, [])
  const start = (withSound: boolean) => {
    if (withSound) turnOn()
    setStage('reading')
  }
  useEffect(() => () => {
    scape.current?.close()
    scape.current = null
  }, [])
  useEffect(() => {
    const player = scape.current
    if (stage !== 'reading' || !player || !sound) return
    const panel = frames[frame]?.panel
    const track = music[frame]
    if (track) player.setMusic(track)
    if (panel) player.show(soundRefs(panel, data.files), panel.lines)
  }, [stage, sound, frame, frames, music, data.files])

  const next = useCallback(() => setAt((a) => {
    const count = pages[a.page]?.page.panels.length ?? 0
    if (a.reveal < count) return { ...a, reveal: a.reveal + 1 }
    return a.page < pages.length - 1 ? { page: a.page + 1, reveal: 1 } : a
  }), [pages])
  const back = useCallback(() => setAt((a) => {
    if (a.reveal > 1) return { ...a, reveal: a.reveal - 1 }
    return a.page > 0 ? { page: a.page - 1, reveal: pages[a.page - 1]!.page.panels.length } : a
  }), [pages])

  // Auto-run: waits exactly the current frame's time (as the story's owner set it); stops while viewing the guide or when the story ends.
  useEffect(() => {
    if (stage !== 'reading' || hint || last || !current) return
    const panel = current.page.panels[at.reveal - 1]
    if (!panel) return
    const timer = setTimeout(next, holdOf(panel, at.reveal === total) * 1000)
    return () => clearTimeout(timer)
  }, [stage, hint, last, current, at, total, next])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stage !== 'reading') return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        next()
      }
      if (e.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stage, next, back])

  if (!current) return <p className="m-auto max-w-72 text-center text-white/70">Truyện này chưa có trang nào để đọc.</p>
  if (stage === 'intro') return <Intro data={data} onStart={start} />
  return (
    <div className="relative flex h-dvh flex-col bg-[#12162a] text-white select-none">
      <header className="z-10 box-content flex h-12 shrink-0 items-center gap-1 px-3 pt-[env(safe-area-inset-top)]">
        <a href="/" aria-label="Về phòng chat" className="grid size-9 place-items-center rounded-full text-white/80 active:bg-white/10"><ArrowLeft size={20} /></a>
        <b className="min-w-0 flex-1 truncate text-[15px] font-medium text-white/80">{title}</b>
        <button type="button" aria-label={sound ? 'Tắt âm thanh' : 'Bật âm thanh'} className="grid size-9 place-items-center rounded-full text-white/80 active:bg-white/10" onClick={() => (sound ? turnOff() : turnOn())}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
        <button type="button" aria-label="Hướng dẫn đọc" className="grid size-9 place-items-center rounded-full text-white/80 active:bg-white/10" onClick={() => setHint(true)}><CircleHelp size={18} /></button>
      </header>
      <div className="relative min-h-0 flex-1 px-1">
        <ComicPage key={current.key} id={`r-${current.key}`} page={current.page} cast={current.cast} reveal={at.reveal} paper={data.papers[frame]} live className="dm-turn mx-auto h-full w-full" />
        {/* Two halves of the screen to tap: left goes back, right goes on. */}
        <button type="button" aria-label="Lùi lại" className="absolute inset-y-0 left-0 w-1/2 cursor-pointer" onClick={back} />
        <button type="button" aria-label="Xem tiếp" className="absolute inset-y-0 right-0 w-1/2 cursor-pointer" onClick={next} />
      </div>
      {/* Fixed-height footer with the reading controls; at the end the middle turns into "read again". */}
      <footer className="z-10 box-content flex h-14 shrink-0 items-center justify-between gap-2 px-3 pb-[env(safe-area-inset-bottom)]">
        <button type="button" aria-label="Lùi lại" disabled={at.page === 0 && at.reveal <= 1} className="grid size-10 place-items-center rounded-full text-white/80 active:bg-white/10 disabled:opacity-30" onClick={back}><ChevronLeft size={22} /></button>
        {last
          ? <button type="button" className="btn px-5 py-2.5" onClick={() => setAt({ page: 0, reveal: 1 })}><RotateCcw size={16} />Hết truyện · xem lại</button>
          : <span className="text-[13px] text-white/60">Trang {at.page + 1}/{pages.length}</span>}
        <button type="button" aria-label="Xem tiếp" disabled={last} className="grid size-10 place-items-center rounded-full text-white/80 active:bg-white/10 disabled:opacity-30" onClick={next}><ChevronRight size={22} /></button>
      </footer>
      {hint && <Hint onClose={() => setHint(false)} />}
    </div>
  )
}
