import { BookOpen, Check, Copy, Sparkles, Volume2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { LOOKUP_MAX, type LookupResult } from '../../../shared/lookup'
import { IconButton } from '../../../../../core/renderer/components/ui/IconButton'
import { api } from '../../api'
import { useVoice } from '../../store'

interface Picked {
  term: string
  sentence: string
  /** Mouse position when the selection finished. */
  x: number
  y: number
}

/** The selected passage, if it lies within the area allowed for lookup ([data-lookup]). */
function readSelection(x: number, y: number): Picked | null {
  const selection = window.getSelection()
  const term = selection?.toString().trim()
  if (!selection || !term || term.length > LOOKUP_MAX.term) return null
  const node = selection.anchorNode
  const element = node instanceof Element ? node : node?.parentElement
  if (!element?.closest('[data-lookup]')) return null
  const sentence = (element.closest('p') ?? element).textContent?.trim().slice(0, LOOKUP_MAX.sentence) ?? ''
  return { term, sentence, x, y }
}

const between = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/** Selecting text in a message shows two icons beside the mouse: look up with Claude or the macOS dictionary. */
export function SelectionLookup() {
  const report = useVoice((s) => s.report)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [asked, setAsked] = useState<Picked | null>(null)
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const inside = (target: EventTarget | null) => !!host.current?.contains(target as Node)
    const up = (e: MouseEvent) => {
      if (inside(e.target)) return
      // Wait for the browser to settle the selection before reading it.
      setTimeout(() => {
        const next = readSelection(e.clientX, e.clientY)
        setPicked(next)
        if (next) void api.lookup.warm().catch(() => {})
      })
    }
    const down = (e: PointerEvent) => {
      if (inside(e.target)) return
      // Drops the old selection: clicking a place where text cannot be selected leaves it in place, and the next drag
      // would become a drag-and-drop of that text instead of a new selection.
      if (e.button === 0 && !e.shiftKey) window.getSelection()?.removeAllRanges()
      setPicked(null)
      setAsked(null)
    }
    // Scrolling moves the selection elsewhere; a result panel being read is kept.
    const scroll = (e: Event) => {
      if (!inside(e.target)) setPicked(null)
    }
    window.addEventListener('mouseup', up)
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('wheel', scroll, true)
    return () => {
      window.removeEventListener('mouseup', up)
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('wheel', scroll, true)
    }
  }, [])

  useEffect(() => {
    if (!picked && !asked) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setPicked(null)
      setAsked(null)
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [picked, asked])

  return (
    // preventDefault keeps the current selection when clicking an icon.
    <div ref={host} className="no-drag" onMouseDown={(e) => e.preventDefault()}>
      {picked && !asked && (
        <div role="toolbar" aria-label="Tra chữ đang chọn" className="no-drag fixed z-50 flex gap-1 rounded-full bg-brand text-white p-1 shadow-[0_8px_24px_rgb(0_0_0/0.3)]"
          style={{ left: between(picked.x - 36, 8, window.innerWidth - 80), top: picked.y > 52 ? picked.y - 46 : picked.y + 16 }}>
          <IconButton icon={Sparkles} size={14} className="ib-mini" tip={{ title: 'Giải nghĩa bằng Claude', hint: 'Nghĩa tiếng Việt theo ngữ cảnh' }}
            onClick={() => (setAsked(picked), setPicked(null))} />
          <IconButton icon={BookOpen} size={14} className="ib-mini" tip={{ title: 'Từ điển macOS', hint: 'Tra nhanh, không cần mạng' }}
            onClick={() => (setPicked(null), api.lookup.showSystem().catch(report))} />
        </div>
      )}
      {asked && <LookupCard key={`${asked.term}|${asked.x}|${asked.y}`} picked={asked} onClose={() => setAsked(null)} />}
    </div>
  )
}

function LookupCard({ picked, onClose }: { picked: Picked; onClose: () => void }) {
  const report = useVoice((s) => s.report)
  const [result, setResult] = useState<LookupResult | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let current = true
    setError('')
    api.lookup.ask(picked.term, picked.sentence)
      .then((r) => current && setResult(r))
      .catch((e: Error) => current && setError(e.message.replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '')))
    return () => {
      current = false
    }
  }, [attempt])

  const speak = () => {
    const utterance = new SpeechSynthesisUtterance(picked.term)
    if (result?.language) utterance.lang = result.language
    speechSynthesis.cancel()
    speechSynthesis.speak(utterance)
  }
  const copy = () => {
    if (!result) return
    navigator.clipboard.writeText(`${picked.term}: ${result.meaning}`).then(() => setCopied(true)).catch(report)
  }
  const below = picked.y < window.innerHeight / 2
  const width = Math.min(300, window.innerWidth - 16)

  return (
    <div role="dialog" aria-label="Giải nghĩa" className="no-drag scroll fixed z-50 overflow-y-auto rounded-[22px] border border-black/5 bg-white p-3 shadow-[0_16px_40px_rgb(0_0_0/0.22)]"
      style={{
        width, left: between(picked.x - width / 2, 8, window.innerWidth - width - 8),
        ...(below ? { top: picked.y + 16 } : { bottom: window.innerHeight - picked.y + 16 }),
        maxHeight: (below ? window.innerHeight - picked.y : picked.y) - 24
      }}>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold break-words">{picked.term}</p>
          {result?.phonetic && <p className="text-[11px] text-neutral-500">{result.phonetic}</p>}
        </div>
        <IconButton icon={Volume2} size={13} className="ib-flat" label="Nghe phát âm" onClick={speak} />
        <IconButton icon={copied ? Check : Copy} size={13} className="ib-flat" label="Sao chép nghĩa" disabled={!result} onClick={copy} />
        <IconButton icon={X} size={13} className="ib-flat" label="Đóng" onClick={onClose} />
      </div>
      {error ? (
        <div className="mt-2 text-[12px] text-rose-600">
          <p>{error}</p>
          <button type="button" className="mt-1 cursor-pointer font-semibold underline" onClick={() => setAttempt(attempt + 1)}>Thử lại</button>
        </div>
      ) : !result ? (
        <span className="dots mt-3" aria-label="Đang tra"><i /><i /><i /></span>
      ) : (
        <div className="mt-2 space-y-2 text-[12px] leading-snug">
          <p className="text-[14px] font-medium">{result.meaning}</p>
          {result.inContext && <p className="rounded-2xl bg-petal px-2.5 py-1.5"><b className="font-semibold text-brand">Trong câu này: </b>{result.inContext}</p>}
          {result.example && (
            <p>{result.example}{result.exampleVi && result.exampleVi !== result.example && <span className="block text-neutral-500">{result.exampleVi}</span>}</p>
          )}
        </div>
      )}
    </div>
  )
}
