import { ArrowLeft, Turtle, Volume2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Timeline } from '../../shared/content'
import { SLOW, speak } from '../speech'

export const PAGE = 'sheet scroll mx-auto min-h-0 w-full max-w-[820px] space-y-3 text-[13px]'

export function Say({ text, size = 15, label, slow }: { text: string; size?: number; label?: string; slow?: boolean }) {
  const button = (rate: number | undefined, name: string, icon: ReactNode) => (
    <button type="button" aria-label={`${name}: ${text}`} title={name} className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full p-1.5 text-brand hover:bg-blush"
      onClick={(e) => (e.stopPropagation(), speak(text, rate))}>
      {icon}{label && rate === undefined && <span className="pr-1 text-[12px] font-medium">{label}</span>}
    </button>
  )
  return (
    <span className="inline-flex shrink-0">
      {button(undefined, 'Nghe', <Volume2 size={size} />)}
      {slow && button(SLOW, 'Nghe chậm', <Turtle size={size} />)}
    </span>
  )
}

/** Text between **two asterisks** is printed bold. */
export const Rich = ({ text }: { text: string }) => <>{text.split('**').map((part, i) => (i % 2 ? <b key={i} className="text-brand">{part}</b> : part))}</>

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemax={max} title={`${label}: ${value}/${max}`} className="h-2 overflow-hidden rounded-full bg-blush">
      <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  )
}

export function Back({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex min-w-0 cursor-pointer items-center gap-1 text-[12px] font-medium text-neutral-500 hover:text-ink">
      <ArrowLeft size={14} className="shrink-0" /><span className="truncate">{children}</span>
    </button>
  )
}

/** The Vietnamese meaning button is hidden by default: think of it yourself first, then look. */
export function Reveal({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return open ? <>{children}</> : <button type="button" className="chip" onClick={() => setOpen(true)}>{label}</button>
}

/** Memory diagram for tenses: a past – now – future axis. */
export function TimeAxis({ items }: { items: Timeline[] }) {
  return (
    <div className="space-y-2 rounded-[20px] bg-petal p-3">
      {items.map((item, i) => (
        <figure key={i}>
          <svg viewBox="0 0 400 44" className="w-full max-w-[480px]" role="img" aria-label={item.label}>
            <line x1="8" y1="22" x2="388" y2="22" stroke="#c3cbd8" strokeWidth="2" />
            <path d="M384 17l9 5-9 5z" fill="#c3cbd8" />
            <line x1="200" y1="8" x2="200" y2="30" stroke="#222a39" strokeWidth="2" />
            <text x="200" y="42" textAnchor="middle" fontSize="10" fill="#222a39">bây giờ</text>
            <text x="8" y="42" fontSize="10" fill="#737a88">quá khứ</text>
            <text x="392" y="42" textAnchor="end" fontSize="10" fill="#737a88">tương lai</text>
            {item.span && <rect x={item.span[0] * 4} y="15" width={(item.span[1] - item.span[0]) * 4} height="14" rx="7" fill="#479fd8" opacity="0.28" />}
            {item.span && item.wave && <path d={`M${item.span[0] * 4 + 4} 22 ${'q4 -7 8 0 t8 0 '.repeat(Math.floor(((item.span[1] - item.span[0]) * 4 - 8) / 16))}`} fill="none" stroke="#479fd8" strokeWidth="2" />}
            {item.points?.map((p) => <circle key={p} cx={p * 4} cy="22" r="6" fill="#479fd8" />)}
          </svg>
          <figcaption className="text-[11px] text-neutral-500">{item.label}</figcaption>
        </figure>
      ))}
    </div>
  )
}

/** When the number of seconds changes, remount the component using `key`. */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    if (!running) return
    // Computed from real time, not by counting ticks, so it stays right when the window is hidden.
    const end = Date.now() + left * 1000
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 250)
    return () => clearInterval(timer)
  }, [running])
  useEffect(() => {
    if (running && left === 0) onEnd()
  }, [left, running])
  return left
}

export const result = (r: { correct: number; total: number; level?: string }) => (r.total ? `${r.correct}/${r.total}` : r.level ? `mức ${r.level}` : 'đã luyện')

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length
