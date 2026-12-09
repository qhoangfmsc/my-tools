import { ChevronLeft, ChevronRight, Pause, Play, Presentation, Share2, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { core } from '../../../core/renderer/api'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { ShareRooms } from '../../../core/renderer/components/ui/ShareRooms'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import { reportError } from '../../../core/renderer/store'
import type { LanShareChoices } from '../../../core/shared/lan'
import { paperChoices } from '../shared/paper'
import { holdOf, moodTrack, musicChoices, musicTrack, soundRefs } from '../shared/sound'
import { LIMITS, type Dream } from '../shared/types'
import { api } from './api'
import { ComicPage } from './ComicPage'
import { Editor } from './Editor'
import { Filmstrip } from './Filmstrip'
import { MusicDialog } from './MusicDialog'
import { PaperDialog } from './PaperDialog'
import { Soundscape } from './soundscape'
import { useDream } from './store'
import { useSavedText } from './useSavedText'
import { useSmooth } from './useSmooth'

/** Read the story: click the page to show the next frame, flip when the page ends. */
export function Reader({ dream, from }: { dream: Dream; from: { partId: string; page: number } }) {
  useSmooth()
  const close = useDream((s) => s.read)
  const pages = useMemo(() => dream.parts.flatMap((part) => part.pages.map((page, i) => ({ page, index: i, partId: part.id, cast: part.looks, key: `${part.id}-${i}` }))), [dream])
  // Opens on the chosen page; you can still flip back and forth through the whole story.
  const [at, setAt] = useState(() => ({ page: Math.max(0, pages.findIndex((p) => p.partId === from.partId && p.index === from.page)), reveal: 1 }))
  const [auto, setAuto] = useState(true)
  const current = pages[at.page]
  const total = current?.page.panels.length ?? 0
  const last = at.page === pages.length - 1 && at.reveal >= total

  const next = useCallback(() => setAt((a) => {
    const count = pages[a.page]?.page.panels.length ?? 0
    if (a.reveal < count) return { ...a, reveal: a.reveal + 1 }
    return a.page < pages.length - 1 ? { page: a.page + 1, reveal: 1 } : a
  }), [pages])
  const back = useCallback(() => setAt((a) => {
    if (a.reveal > 1) return { ...a, reveal: a.reveal - 1 }
    return a.page > 0 ? { page: a.page - 1, reveal: pages[a.page - 1]!.page.panels.length } : a
  }), [pages])

  const sound = useDream((s) => s.settings.sound)
  const saveSettings = useDream((s) => s.saveSettings)
  const files = useDream((s) => s.settings.files)
  const [editing, setEditing] = useState(false)
  const [rooms, setRooms] = useState<LanShareChoices | null>(null)
  const [sharing, setSharing] = useState(false)
  const [blurb, setBlurb, saveBlurb] = useSavedText(dream.blurb ?? '', (value) => useDream.getState().change(() => api.dreams.blurb(dream.id, value)))
  const loadShare = useCallback(() => api.share.info(dream.id).then(setRooms, reportError), [dream.id])
  const player = useRef<Soundscape | null>(null)
  // All frames of the story joined into one sequence, numbered continuously.
  const frames = useMemo(() => pages.flatMap((p, pageAt) => p.page.panels.map((panel, index) => ({ panel, partId: p.partId, page: p.index, pageAt, index }))), [pages])
  const frame = Math.max(0, frames.findIndex((f) => f.pageAt === at.page && f.index === at.reveal - 1))
  const choices = useMemo(() => musicChoices(frames.map((f) => f.panel), dream.music, files), [frames, dream.music, files])
  const moods = useMemo(() => moodTrack(pages.map((p) => p.page)).flat(), [pages])
  const music = useMemo(() => musicTrack(choices, moods), [choices, moods])
  const papers = useMemo(() => paperChoices(frames.map((f) => f.panel)), [frames])
  const picking = useDream((s) => s.picking)
  const tryingMusic = picking?.kind === 'music'
  // While the music picker popup is open the story is fully silent, so only the preview in the popup is heard.
  const playing = tryingMusic ? 'off' : music[frame]
  const jump = useCallback((to: number) => {
    const target = frames[to]
    if (target) setAt({ page: target.pageAt, reveal: target.index + 1 })
    setAuto(false)
  }, [frames])

  // Slideshow: fullscreen, only the story remains; when the mouse stays still the cursor and the exit button hide too.
  const root = useRef<HTMLDivElement>(null)
  const [showing, setShowing] = useState(false)
  const [moved, setMoved] = useState(false)
  useEffect(() => {
    const onChange = () => setShowing(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      if (document.fullscreenElement) void document.exitFullscreen()
    }
  }, [])
  useEffect(() => {
    if (!moved) return
    const timer = setTimeout(() => setMoved(false), 2500)
    return () => clearTimeout(timer)
  }, [moved])
  const present = () => {
    if (last) setAt({ page: 0, reveal: 1 })
    setAuto(true)
    root.current?.requestFullscreen().catch(reportError)
  }
  useEffect(() => {
    if (!sound) return
    const scape = new Soundscape(new AudioContext(), api.files.read, reportError)
    player.current = scape
    // Hiding the window mutes, reopening resumes playback.
    const off = core.onEvent((event) => event.type === 'window' && scape.pause(!event.shown))
    return () => {
      off()
      scape.close()
      player.current = null
    }
  }, [sound])
  useEffect(() => {
    if (tryingMusic) player.current?.show([])
    if (playing) player.current?.setMusic(playing, tryingMusic)
  }, [sound, playing])
  useEffect(() => {
    const panel = frames[frame]?.panel
    if (panel) player.current?.show(soundRefs(panel, files), panel.lines)
    // Only sounds again when moving to another panel or changing this panel's sound, not when editing the time or music.
  }, [sound, frame, String(frames[frame] && soundRefs(frames[frame].panel, files))])

  useEffect(() => {
    if (!auto || last || !current || picking) return
    const panel = current.page.panels[at.reveal - 1]
    if (!panel) return
    const timer = setTimeout(next, holdOf(panel, at.reveal === total) * 1000)
    return () => clearTimeout(timer)
  }, [auto, at, last, current, next, picking])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // While selecting or typing in the adjustment panel the arrow keys do not flip pages.
      if (useDream.getState().picking || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        next()
      }
      if (e.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, back])

  if (!current) return null
  const comic = (
    <button type="button" className={`min-h-0 min-w-0 flex-1 ${showing && !moved ? 'cursor-none' : 'cursor-pointer'}`} aria-label="Khung tiếp theo" onClick={next}>
      <ComicPage key={current.key} id={`r-${current.key}`} page={current.page} cast={current.cast} reveal={at.reveal} paper={papers[frame]} live className="dm-turn mx-auto h-full w-full" />
    </button>
  )
  return (
    <div ref={root} onMouseMove={() => showing && setMoved(true)}
      className={`absolute inset-0 z-30 flex flex-col text-white ${showing ? 'bg-black' : 'gap-2 rounded-[26px] bg-[#12162a] p-3'}`}>
      {!showing && (
        <header className="flex items-center justify-between gap-2">
          <h2 className="truncate !text-white/70">{dream.title}</h2>
          <div className="flex items-center gap-2">
            <IconButton icon={SlidersHorizontal} className="ib-mini" align="right" side="bottom" active={editing} tip={{ title: 'Chỉnh sửa' }}
              onClick={() => (setEditing(!editing), setAuto(false))} />
            <IconButton icon={Share2} className="ib-mini" align="right" side="bottom" tip={{ title: 'Chia sẻ truyện', hint: 'Mời người trong cùng mạng vào đọc (chỉ xem)' }}
              onClick={() => (setAuto(false), setSharing(true), void loadShare())} />
            <IconButton icon={Presentation} className="ib-mini" align="right" side="bottom" tip={{ title: 'Chế độ trình chiếu', hint: 'Toàn màn hình, tự chạy như xem phim' }} onClick={present} />
            <IconButton icon={sound ? Volume2 : VolumeX} className="ib-mini" align="right" side="bottom" tip={{ title: sound ? 'Tắt âm thanh' : 'Bật âm thanh' }} onClick={() => void saveSettings({ sound: !sound })} />
            <IconButton icon={X} className="ib-mini" align="right" side="bottom" tip={{ title: 'Đóng truyện', keys: 'Escape' }} onClick={() => close(null)} />
          </div>
        </header>
      )}
      <div className="flex min-h-0 flex-1 gap-3">
        {editing && !showing && <Filmstrip pages={pages} frames={frames} at={frame} choices={choices} files={files} jump={jump} />}
        {comic}
        {editing && !showing && <Editor dream={dream} frames={frames} at={frame} choices={choices} papers={papers} jump={jump} preview={(ref) => player.current?.preview(ref)} />}
      </div>
      {sharing && (
        <Popup title="Chia sẻ truyện" className="bg-white text-ink" onClose={() => setSharing(false)}>
          <p className="mb-2.5 text-[12px] text-neutral-600">Mọi người trong phòng sẽ đọc được truyện này dạng trình chiếu: chạm nửa phải để sang tiếp, nửa trái để lùi. Họ không sửa được gì. Nhạc và tiếng bạn tự thêm vào truyện cũng được gửi cho người trong phòng nghe.</p>
          <label htmlFor="dream-blurb" className="mb-1 block text-[12px] font-semibold">Giới thiệu truyện <span className="font-normal text-neutral-400">(khách thấy trước khi đọc)</span></label>
          <textarea id="dream-blurb" rows={3} maxLength={LIMITS.description} className="field mb-3 w-full resize-none text-[12px] select-text" placeholder="Truyện này kể về…" value={blurb} onChange={(e) => setBlurb(e.target.value)} onBlur={() => void saveBlurb()} />
          <ShareRooms kind="dream" choices={rooms} onShare={async (roomId) => (await api.share.to(dream.id, roomId), await loadShare())} onStop={async (shareId) => (await api.share.stop(shareId), await loadShare())} />
        </Popup>
      )}
      {tryingMusic && !showing && <MusicDialog dream={dream} pages={pages} frames={frames} choices={choices} moods={moods} />}
      {picking?.kind === 'paper' && !showing && <PaperDialog dream={dream} pages={pages} frames={frames} choices={papers} />}
      {showing ? (
        moved && <div className="absolute top-4 right-4"><IconButton icon={X} className="ib-mini" align="right" side="bottom" tip={{ title: 'Thoát trình chiếu', keys: 'Escape' }} onClick={() => void document.exitFullscreen()} /></div>
      ) : (
        <footer className="flex items-center justify-center gap-3">
          <IconButton icon={ChevronLeft} className="ib-mini" tip={{ title: 'Lùi lại', keys: 'Left' }} onClick={back} />
          <IconButton icon={auto && !last ? Pause : Play} tip={{ title: auto && !last ? 'Dừng tự chạy' : last ? 'Xem lại từ đầu' : 'Tự chạy' }}
            onClick={() => {
              if (last) setAt({ page: 0, reveal: 1 })
              setAuto(last || !auto)
            }} />
          <IconButton icon={ChevronRight} className="ib-mini" tip={{ title: 'Tiếp', keys: 'Right' }} onClick={next} />
          <span className="text-[11px] text-white/60">Trang {at.page + 1}/{pages.length}</span>
        </footer>
      )}
    </div>
  )
}
