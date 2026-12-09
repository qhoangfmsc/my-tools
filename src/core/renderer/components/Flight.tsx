import type { Effect } from '../../shared/types'
import { useCore } from '../store'
import { FLIGHTS } from './flights'

/** Transition screen: travels to the "land" of the mini app about to open, following the chosen effect. Covers the whole app frame. */
export function Flight({ name, place, icon, effect }: { name: string; place?: string; icon?: string; effect?: Effect }) {
  const selected = useCore((s) => s.settings.effect)
  const scene = FLIGHTS[effect ?? selected]
  const [soil, grass] = scene.island
  return (
    <div role="status" aria-live="polite" className="flight absolute inset-0 z-50 grid place-content-center justify-items-center gap-3 overflow-hidden px-4"
      style={{ background: scene.background }}>
      {scene.sky}
      <svg viewBox="0 0 320 180" className="relative w-full max-w-[380px] overflow-visible" aria-hidden>
        {scene.drift}
        <g className="flight-land">
          <path d="M218 128q42 -16 84 0q-8 30 -42 40q-34 -10 -42 -40z" fill={soil} />
          <ellipse cx="260" cy="128" rx="42" ry="11" fill={grass} />
          <path d="M260 126v-20" stroke="#8a6a52" strokeWidth="3" strokeLinecap="round" />
          <rect x="239" y="64" width="42" height="42" rx="13" fill="#fff" stroke="#479fd8" strokeWidth="2" />
          {icon && <image href={icon} x="246" y="71" width="28" height="28" />}
        </g>
        <g className="flight-arrive">
          <g className="flight-plane">{scene.ride}</g>
        </g>
      </svg>
      <p className={`relative text-center text-[14px] font-medium ${scene.night ? 'text-white' : 'text-neutral-600'}`}>{scene.verb} {place ? `${place} ${name}` : name}…</p>
    </div>
  )
}
