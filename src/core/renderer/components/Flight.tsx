const CLOUD = 'M12 20a10 10 0 0 1 2-19.8A14 14 0 0 1 40 4a9 9 0 0 1 2 16z'

/** Mây: [độ cao, cỡ, giây bay hết một lượt, lệch pha]. */
const CLOUDS = [[18, 1, 3.2, 0], [62, 0.6, 4.4, 1.5], [132, 0.8, 2.6, 0.9], [40, 0.45, 5, 3.6]] as const

/** Màn chuyển cảnh: máy bay bay tới "vùng đất" của mini app sắp mở. Phủ kín khung app. */
export function Flight({ name, place, icon }: { name: string; place?: string; icon?: string }) {
  return (
    <div role="status" aria-live="polite" className="flight absolute inset-0 z-50 grid place-content-center justify-items-center gap-3 px-4">
      <svg viewBox="0 0 320 180" className="w-full max-w-[380px] overflow-visible" aria-hidden>
        {CLOUDS.map(([y, scale, seconds, delay]) => (
          <g key={y} className="flight-cloud" style={{ animationDuration: `${seconds}s`, animationDelay: `-${delay}s` }}>
            <path d={CLOUD} fill="#fff" transform={`translate(0 ${y}) scale(${scale})`} />
          </g>
        ))}
        <g className="flight-land">
          <path d="M218 128q42 -16 84 0q-8 30 -42 40q-34 -10 -42 -40z" fill="#d9b48f" />
          <ellipse cx="260" cy="128" rx="42" ry="11" fill="#8fd694" />
          <path d="M260 126v-20" stroke="#8a6a52" strokeWidth="3" strokeLinecap="round" />
          <rect x="239" y="64" width="42" height="42" rx="13" fill="#fff" stroke="#479fd8" strokeWidth="2" />
          {icon && <image href={icon} x="246" y="71" width="28" height="28" />}
        </g>
        <g className="flight-arrive">
          <g className="flight-plane" stroke="#479fd8" strokeWidth="2" strokeLinejoin="round">
            <path className="flight-trail" d="M2 98h44" fill="none" strokeLinecap="round" strokeDasharray="3 9" />
            <path d="M104 90l-16 -26h14l27 26z" fill="#ff8fb1" />
            <path d="M66 92l-9 -22h12l17 22z" fill="#ff8fb1" />
            <path d="M60 88h86a14 14 0 0 1 0 28h-66q-14 -2 -20 -28z" fill="#fff" />
            <path d="M108 104l-24 30h15l33 -30z" fill="#ff8fb1" />
            <g fill="#9ed8ff"><circle cx="112" cy="99" r="3.5" /><circle cx="125" cy="99" r="3.5" /><path d="M140 94h7q6 2 7 8h-14z" /></g>
          </g>
        </g>
      </svg>
      <p className="text-center text-[14px] font-medium text-neutral-600">Đang bay tới {place ? `${place} ${name}` : name}…</p>
    </div>
  )
}
