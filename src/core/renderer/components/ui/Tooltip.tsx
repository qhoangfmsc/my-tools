import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { fitTooltip } from './fit'

export interface Tip {
  title: string
  hint?: string
  keys?: string
}

const SYMBOLS: Record<string, string> = { Control: '⌃', Shift: '⇧', Alt: '⌥', Command: '⌘', CommandOrControl: '⌘', Return: '↩', Enter: '↩', Space: 'Space', Escape: 'Esc' }

const formatKeys = (accelerator: string) => accelerator.split('+').map((k) => SYMBOLS[k] ?? k)

/** Tooltip on hover / focus: button name, what the button does and its shortcut. */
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
  // side and align are only the desired position; when shown it is measured again so nothing is clipped.
  const fit = () => host.current && bubble.current && fitTooltip(host.current, bubble.current)
  // Clicking the button can change the tooltip text immediately while hovering.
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
