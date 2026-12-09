/** Thermometer in the screen corner: a coloured column rises with the outdoor temperature (0–45°). */
export function Thermometer({ temp, className }: { temp?: number; className?: string }) {
  const level = temp === undefined ? 0 : Math.min(1, Math.max(0, temp / 45))
  const top = 70 - level * 56
  const color = temp !== undefined && temp < 20 ? '#3b9be8' : temp !== undefined && temp < 28 ? '#ffa53b' : '#ef4f4f'
  return (
    <svg viewBox="0 0 28 96" className={className} aria-hidden>
      <rect x="8" y="6" width="12" height="70" rx="6" fill="#eef1f5" stroke="#cfd6df" strokeWidth="1.5" />
      <rect x="11" y={top} width="6" height={80 - top} rx="3" fill={color} className="transition-all duration-700" />
      <circle cx="14" cy="80" r="11" fill={color} stroke="#fff" strokeWidth="2" />
      <circle cx="10.5" cy="76.5" r="3" fill="#fff" opacity="0.6" />
    </svg>
  )
}
