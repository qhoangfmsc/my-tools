/** Text on a story page: narration, bubbles of every kind and onomatopoeia. */
import type { Bubble, TextBlock } from '../shared/bubbles'
import type { Sfx } from '../shared/types'

const INK = '#17121f'

function Rows({ block, color, weight, italic }: { block: TextBlock; color: string; weight: number; italic?: boolean }) {
  const lh = block.size * 1.3
  const top = block.y + (block.h - block.rows.length * lh) / 2
  return (
    <text textAnchor="middle" fill={color} fontSize={block.size} fontWeight={weight} fontStyle={italic ? 'italic' : undefined}>
      {block.rows.map((row, i) => <tspan key={i} x={block.x + block.w / 2} y={top + lh * i + block.size}>{row}</tspan>)}
    </text>
  )
}

export function Caption({ block }: { block: TextBlock }) {
  return (
    <g>
      <rect x={block.x} y={block.y} width={block.w} height={block.h} rx={4} fill="#fffaf0" stroke={INK} strokeWidth={2.5} />
      <Rows block={block} color={INK} weight={600} />
    </g>
  )
}

/** Spiky star shape of a shout. */
function burst(cx: number, cy: number, rx: number, ry: number) {
  const points = Array.from({ length: 32 }, (_, i) => {
    const angle = (i / 32) * Math.PI * 2
    const reach = i % 2 ? 0.82 : 1.04 + ((i * 7) % 5) * 0.035
    return `${cx + Math.cos(angle) * rx * reach},${cy + Math.sin(angle) * ry * reach}`
  })
  return `M${points.join('L')}Z`
}

/** Bubble tail: a triangle from inside the bubble pointing to the speaker's mouth, moderately long. */
function tailPath(bubble: Bubble) {
  if (!bubble.tail) return null
  const cx = bubble.x + bubble.w / 2
  const cy = bubble.y + bubble.h / 2
  const dx = bubble.tail[0] - cx
  const dy = bubble.tail[1] - cy
  const far = Math.hypot(dx, dy)
  const edge = 1 / Math.max(Math.abs(dx) / (bubble.w / 2), Math.abs(dy) / (bubble.h / 2), 1e-6)
  if (edge >= 1) return null
  const reach = Math.min(far, far * edge + 26)
  const [ux, uy] = [dx / far, dy / far]
  const base = Math.max(0, far * edge - 8)
  return `M${cx + ux * base - uy * 10} ${cy + uy * base + ux * 10}L${cx + ux * reach} ${cy + uy * reach}L${cx + ux * base + uy * 10} ${cy + uy * base - ux * 10}Z`
}

export function SpeechBubble({ bubble }: { bubble: Bubble }) {
  const kind = bubble.line.kind ?? 'say'
  const { x, y, w, h } = bubble
  const tail = tailPath(bubble)
  const paint = { fill: '#fff', stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const }
  let shape
  if (kind === 'shout') shape = <path d={burst(x + w / 2, y + h / 2, w / 2, h / 2)} {...paint} />
  else if (kind === 'think') {
    // Cloud: draw the outlines of the lumps first, then fill white over them so only the outer outline remains.
    const puffs: [number, number, number][] = []
    // Cloud lumps are placed densely enough to overlap, however wide the bubble is.
    const steps = Math.ceil((w - 24) / 17)
    for (let i = 0; i <= steps; i++) puffs.push([x + 12 + ((w - 24) * i) / steps, y + 11, 12 + (i % 2) * 2], [x + 12 + ((w - 24) * i) / steps, y + h - 11, 13 - (i % 2) * 2])
    puffs.push([x + 12, y + h / 2, 15], [x + w - 12, y + h / 2, 15])
    const cloud = (extra: object) => <>{puffs.map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} {...extra} />)}<rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} {...extra} /></>
    const dots = bubble.tail && [0.35, 0.6].map((t, i) => <circle key={i} cx={x + w / 2 + (bubble.tail![0] - x - w / 2) * t} cy={y + h + (bubble.tail![1] - y - h) * t} r={6 - i * 2.5} {...paint} strokeWidth={2} />)
    shape = <>{cloud(paint)}{cloud({ fill: '#fff' })}{bubble.tail && bubble.tail[1] > y + h && dots}</>
  } else {
    const dashed = kind === 'whisper' ? { strokeDasharray: '6 5', strokeWidth: 2.2 } : {}
    shape = (
      <>
        {tail && <path d={tail} {...paint} {...dashed} />}
        <rect x={x} y={y} width={w} height={h} rx={Math.min(h / 2, 22)} {...paint} {...dashed} />
        {/* Erase the stretch of outline where the tail joins. */}
        {tail && <path d={tail} fill="#fff" />}
      </>
    )
  }
  return (
    <g>
      {kind === 'shout' && tail && <path d={tail} {...paint} />}
      {shape}
      <Rows block={bubble} color={kind === 'whisper' ? '#5b5568' : INK} weight={kind === 'shout' ? 800 : 500} italic={kind === 'whisper' || kind === 'think'} />
    </g>
  )
}

export function SoundEffect({ sfx, x, y }: { sfx: Sfx; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${sfx.angle})`}>
      <text className="dm-sfx" textAnchor="middle" fontSize={sfx.size} fontWeight={900} fontStyle="italic" letterSpacing={1} fill={sfx.color} stroke={INK} strokeWidth={sfx.size / 6} strokeLinejoin="round" paintOrder="stroke">{sfx.text}</text>
    </g>
  )
}
