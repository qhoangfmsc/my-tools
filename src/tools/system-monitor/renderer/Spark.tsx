/** A small line chart. `max` fixed (100 for %) or left empty to scale to the largest number. */
export function Spark({ values, color, max }: { values: number[]; color: string; max?: number }) {
  const top = max ?? Math.max(1, ...values)
  const W = 100
  const H = 28
  const step = W / Math.max(1, values.length - 1)
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${(H - (Math.min(v, top) / top) * (H - 2) - 1).toFixed(1)}`)
  if (points.length < 2) return <svg viewBox={`0 0 ${W} ${H}`} className="h-7 w-full" aria-hidden />
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-7 w-full" aria-hidden>
      <polygon points={`0,${H} ${points.join(' ')} ${W},${H}`} fill={color} opacity=".12" />
      <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}
