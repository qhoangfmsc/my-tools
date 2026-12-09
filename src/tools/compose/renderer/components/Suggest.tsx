import { LoaderCircle, RotateCcw, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { errorText } from '../../../../core/renderer/store'
import type { Suggestion } from '../../shared/api'
import { syllablesOf } from '../../shared/rhyme'
import { LIMITS } from '../../shared/types'
import { api } from '../api'
import { useCompose } from '../store'

type Result = { state: 'loading' } | { state: 'error'; message: string } | { state: 'done'; data: Suggestion }

/** Number of syllables of the highlighted text. */
const count = (text: string) => syllablesOf(text).length

export function Chip({ text }: { text: string }) {
  const picked = useCompose((s) => s.picked.includes(text))
  const toggle = useCompose((s) => s.togglePicked)
  return (
    <button type="button" aria-pressed={picked} title={picked ? 'Bấm để bỏ đánh dấu' : 'Bấm để đánh dấu là vần hay'} onClick={() => toggle(text)}
      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[13px] transition ${picked ? 'bg-brand text-white' : 'bg-blush text-brand hover:bg-brand/20'}`}>
      {text}
    </button>
  )
}

/** Rhyme suggestion panel for the highlighted text. */
function Panel() {
  const { suggest, closeSuggest, noteRhyme } = useCompose()
  const [result, setResult] = useState<Result>({ state: 'loading' })
  const [again, setAgain] = useState(0)

  useEffect(() => {
    if (!suggest) return
    let alive = true
    setResult({ state: 'loading' })
    api.rhymes.find(suggest.selection)
      .then((data) => { if (alive) { setResult({ state: 'done', data }); if (data.words.length) noteRhyme({ selection: suggest.selection, ...data }) } })
      .catch((error) => alive && setResult({ state: 'error', message: errorText(error) }))
    return () => { alive = false }
  }, [suggest, again])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), closeSuggest())
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const placement = useMemo(() => {
    if (!suggest) return {}
    const { x, y, above } = suggest.anchor
    const left = Math.max(8, Math.min(x - 160, window.innerWidth - 336))
    return above ? { left, bottom: window.innerHeight - y + 8, maxHeight: Math.min(440, y - 16) } : { left, top: y + 8, maxHeight: Math.min(440, window.innerHeight - y - 16) }
  }, [suggest])

  if (!suggest) return null
  return (
    <div role="dialog" aria-label="Gợi ý" style={placement} onMouseDown={(e) => e.stopPropagation()}
      className="fixed z-40 w-[328px] space-y-3 overflow-y-auto rounded-2xl bg-white p-3 text-[13px] shadow-[0_12px_36px_rgb(0_0_0/0.22)]">
      <div className="flex items-center gap-2">
        <Search size={15} className="shrink-0 text-neutral-300" />
        <p className="min-w-0 flex-1 truncate font-semibold">{suggest.selection}</p>
        <IconButton icon={X} size={14} className="ib-mini ib-plain" align="right" tip={{ title: 'Đóng', keys: 'Escape' }} onClick={closeSuggest} />
      </div>
      {result.state === 'loading' && <p className="flex items-center gap-2 text-neutral-500"><LoaderCircle size={15} className="animate-spin" />Đang tìm cụm cùng vần…</p>}
      {result.state === 'error' && (
        <div className="flex items-start gap-2 text-rose-600">
          <p className="min-w-0 flex-1">{result.message}</p>
          <IconButton icon={RotateCcw} size={14} className="ib-mini ib-plain" align="right" tip={{ title: 'Thử lại' }} onClick={() => setAgain(again + 1)} />
        </div>
      )}
      {result.state === 'done' && (
        <section className="space-y-1.5">
          <h3 className="text-[11px] font-bold tracking-[0.06em] text-neutral-500">VẦN <span className="text-brand">{result.data.van.join(' · ')}</span></h3>
          {result.data.words.length === 0 && <p className="text-neutral-500">Từ điển chưa có cụm nào cùng vần, thử tô đen chữ khác.</p>}
          <div className="flex flex-wrap gap-1.5">{result.data.words.map((w) => <Chip key={w} text={w} />)}</div>
        </section>
      )}
    </div>
  )
}

/** Highlighting text in the lyrics (the editor or the recorded lines) shows a rhyme-suggestion icon right beside it; click it to look up. */
export function Suggest() {
  const openSuggest = useCompose((s) => s.openSuggest)
  const [pick, setPick] = useState<{ text: string; x: number; y: number } | null>(null)

  useEffect(() => {
    const onSelect = () => {
      const sel = window.getSelection()
      const node = sel?.anchorNode
      const host = (node instanceof Element ? node : node?.parentElement)?.closest('[data-suggest]')
      const text = sel?.toString().replace(/\s+/g, ' ').trim() ?? ''
      if (!sel || sel.isCollapsed || !sel.rangeCount || !host || !text || count(text) > LIMITS.rhymeSyllables) return setPick(null)
      const rect = sel.getRangeAt(sel.rangeCount - 1).getBoundingClientRect()
      setPick({ text, x: rect.right, y: rect.bottom })
    }
    document.addEventListener('selectionchange', onSelect)
    return () => document.removeEventListener('selectionchange', onSelect)
  }, [])

  return (
    <>
      {pick && (
        <div className="fixed z-30" style={{ left: Math.min(pick.x + 4, window.innerWidth - 40), top: pick.y + 4 }}>
          <IconButton icon={Search} size={15} className="ib-dark ib-mini shadow-[0_4px_14px_rgb(0_0_0/0.25)]" align="right" side="bottom"
            tip={{ title: 'Gợi ý vần', hint: 'Cụm cùng vần với chữ đang tô đen, tra từ điển có sẵn' }}
            onClick={() => { openSuggest({ selection: pick.text, anchor: { x: pick.x, y: pick.y, above: pick.y > window.innerHeight * 0.55 } }); setPick(null) }} />
        </div>
      )}
      <Panel />
    </>
  )
}
