import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { IconButton } from '../../../core/renderer/components/ui/IconButton'
import type { Dream } from '../shared/types'
import { ComicPage } from './ComicPage'
import { useDream } from './store'

/** Thời gian dừng ở một khung khi tự chạy: đủ đọc hết chữ. */
const dwell = (chars: number) => 2200 + chars * 55

/** Đọc truyện: bấm vào trang để hiện khung tiếp theo, hết trang thì lật. */
export function Reader({ dream, from }: { dream: Dream; from: string }) {
  const close = useDream((s) => s.read)
  const pages = useMemo(() => dream.parts.flatMap((part) => part.pages.map((page, i) => ({ page, partId: part.id, cast: part.looks, key: `${part.id}-${i}` }))), [dream])
  // Mở ở trang đầu của phần được chọn; vẫn lật lui lật tới được cả truyện.
  const [at, setAt] = useState(() => ({ page: Math.max(0, pages.findIndex((p) => p.partId === from)), reveal: 1 }))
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

  useEffect(() => {
    if (!auto || last || !current) return
    const panel = current.page.panels[at.reveal - 1]
    const timer = setTimeout(next, dwell((panel?.caption.length ?? 0) + (panel?.lines.reduce((n, l) => n + l.text.length, 0) ?? 0)))
    return () => clearTimeout(timer)
  }, [auto, at, last, current, next])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') (e.preventDefault(), next())
      if (e.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, back])

  if (!current) return null
  return (
    <div className="absolute inset-0 z-30 flex flex-col gap-2 rounded-[26px] bg-[#12162a] p-3 text-white">
      <header className="flex items-center justify-between gap-2">
        <h2 className="truncate !text-white/70">{dream.title}</h2>
        <IconButton icon={X} className="ib-mini" align="right" tip={{ title: 'Đóng truyện', keys: 'Escape' }} onClick={() => close(null)} />
      </header>
      <button type="button" className="min-h-0 flex-1 cursor-pointer" aria-label="Khung tiếp theo" onClick={next}>
        <ComicPage key={current.key} id={`r-${current.key}`} page={current.page} cast={current.cast} reveal={at.reveal} className="dm-turn mx-auto h-full w-full" />
      </button>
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
    </div>
  )
}
