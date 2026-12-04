import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { fitTooltip } from './fit'

export interface Tip {
  title: string
  hint?: string
  keys?: string
}

const SYMBOLS: Record<string, string> = { Control: '⌃', Shift: '⇧', Alt: '⌥', Command: '⌘', CommandOrControl: '⌘', Return: '↩', Enter: '↩', Space: 'Space', Escape: 'Esc' }

export const formatKeys = (accelerator: string) => accelerator.split('+').map((k) => SYMBOLS[k] ?? k)

/** Tooltip khi rê chuột / focus: tên nút, nút làm gì và phím tắt. */
export function Tooltip({ tip, side = 'top', align = 'center', children }: {
  tip: Tip
  side?: 'top' | 'bottom'
  align?: 'left' | 'center' | 'right'
  children: ReactNode
}) {
  const vertical = side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
  const horizontal = { left: 'left-0', center: 'left-1/2 -translate-x-1/2', right: 'right-0' }[align]
  const host = useRef<HTMLSpanElement>(null)
  const bubble = useRef<HTMLSpanElement>(null)
  // side và align chỉ là vị trí mong muốn; lúc hiện thì đo lại để không bị cắt.
  const fit = () => host.current && bubble.current && fitTooltip(host.current, bubble.current)
  // Bấm nút có thể đổi chữ tooltip ngay khi đang rê chuột.
  useLayoutEffect(() => void (host.current?.matches(':hover') && fit()), [tip.title, tip.hint])
  return (
    <span ref={host} className="no-drag tip-host relative inline-flex" onPointerEnter={fit} onFocus={fit}>
      {children}
      <span ref={bubble} role="tooltip" className={`tip ${vertical} ${horizontal}`}>
        <span className="flex items-center gap-2">
          <b className="font-semibold">{tip.title}</b>
          {tip.keys && <span className="ml-auto flex gap-0.5">{formatKeys(tip.keys).map((k) => <kbd key={k}>{k}</kbd>)}</span>}
        </span>
        {tip.hint && <span className="mt-0.5 block text-white/60">{tip.hint}</span>}
      </span>
    </span>
  )
}
