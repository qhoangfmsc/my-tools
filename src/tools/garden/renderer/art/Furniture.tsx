/** Ceiling lamp (100×100 frame, hanging from the top edge) and large items in the room corner (100×140 frame, feet touching the bottom). */
const cord = (to: number, color = '#6b5a52') => <path d={`M50 0V${to}`} stroke={color} strokeWidth="2" />

export const LAMPS: Record<string, React.ReactNode> = {
  'lamp-dome': <>{cord(46)}<path d="M22 76q2-32 28-32t28 32Z" fill="#f0795f" /><ellipse cx="50" cy="76" rx="28" ry="5" fill="#d8614a" /><circle cx="50" cy="82" r="8" fill="#ffe79a" /></>,
  'lamp-paper': <>{cord(34)}<ellipse cx="50" cy="62" rx="27" ry="28" fill="#ffdf9a" /><path d="M30 44q20 8 40 0M24 58q26 10 52 0M25 74q25 9 50 0" fill="none" stroke="#eab45a" strokeWidth="2" /><rect x="40" y="31" width="20" height="6" rx="2" fill="#a8703f" /><rect x="40" y="88" width="20" height="6" rx="2" fill="#a8703f" /></>,
  'lamp-star': <>{cord(36)}<path d="M50 34l9 20 22 2-17 15 6 22-20-12-20 12 6-22-17-15 22-2Z" fill="#ffd54a" stroke="#f0ab1c" strokeWidth="4" strokeLinejoin="round" /></>,
  'lamp-bulbs': (
    <>
      {[[28, 48], [50, 74], [72, 58]].map(([x, y]) => (
        <g key={x}><path d={`M${x} 0V${y}`} stroke="#6b5a52" strokeWidth="2" /><rect x={x! - 5} y={y! - 2} width="10" height="8" rx="2" fill="#7b6a60" /><circle cx={x} cy={y! + 15} r="11" fill="#ffe493" stroke="#f0bd4a" strokeWidth="2" /></g>
      ))}
    </>
  ),
  'lamp-flower': <>{cord(40)}{[0, 60, 120, 180, 240, 300].map((turn) => <ellipse key={turn} cx="50" cy="48" rx="11" ry="17" fill="#ff9fc0" transform={`rotate(${turn} 50 66)`} />)}<circle cx="50" cy="66" r="13" fill="#ffe27a" /></>,
  'lamp-cloud': <>{cord(38)}<g fill="#fff" stroke="#c3d6ea" strokeWidth="2"><path d="M24 70a15 15 0 0 1 8-27 20 20 0 0 1 37 1 14 14 0 0 1 8 26Z" /></g><path d="M34 70v10M52 70v18M68 70v8" stroke="#c3d6ea" strokeWidth="1.5" />{[[34, 83], [52, 91], [68, 81]].map(([x, y]) => <path key={x} d={`M${x} ${y! - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z`} fill="#ffd54a" />)}</>,
  'lamp-fan': <>{cord(44, '#7b6a60')}<g fill="#c8935c"><ellipse cx="22" cy="52" rx="22" ry="6" /><ellipse cx="78" cy="52" rx="22" ry="6" /><ellipse cx="50" cy="46" rx="6" ry="9" /></g><circle cx="50" cy="54" r="11" fill="#7b6a60" /><path d="M40 62a10 12 0 0 0 20 0Z" fill="#ffe79a" /></>,
  'lamp-moon': <>{cord(28)}<path d="M60 26a32 32 0 1 0 20 52 27 27 0 0 1-20-52Z" fill="#ffe680" stroke="#efc443" strokeWidth="3" strokeLinejoin="round" /></>,
  'lamp-planet': <>{cord(40)}<circle cx="50" cy="64" r="24" fill="#8f9cf0" /><path d="M30 54q20 8 40 0M28 68q22 10 44 0" stroke="#b9c2ff" strokeWidth="4" fill="none" /><ellipse cx="50" cy="66" rx="42" ry="10" fill="none" stroke="#ffcf6b" strokeWidth="4" transform="rotate(-14 50 66)" /></>,
  'lamp-crystal': (
    <>
      {cord(52, '#c99a2e')}
      <path d="M12 62q18 26 38 4 20 22 38-4" fill="none" stroke="#e5b53a" strokeWidth="4" />
      <circle cx="50" cy="56" r="8" fill="#e5b53a" />
      {[12, 50, 88].map((x) => <g key={x}><rect x={x - 3} y={x === 50 ? 38 : 48} width="6" height="14" rx="2" fill="#fff" /><circle cx={x} cy={x === 50 ? 34 : 44} r="5" fill="#ffd76a" /></g>)}
      {[24, 38, 62, 76].map((x) => <path key={x} d={`M${x} 78l4 8-4 8-4-8Z`} fill="#bfe9ff" />)}
    </>
  )
}

const BOOKS = ['#e5675c', '#5aa7d6', '#f2c14e', '#6fbc66', '#9b7fd0', '#ef8f4f']

/** A large item standing in the left corner, feet touching the bottom of the frame. */
export const CORNERS: Record<string, React.ReactNode> = {
  'corner-shelf': (
    <>
      <rect x="10" y="20" width="80" height="116" rx="4" fill="#a8703f" /><rect x="16" y="26" width="68" height="104" fill="#7e5230" />
      {[58, 92, 126].map((shelf, row) => (
        <g key={shelf}>
          <rect x="16" y={shelf} width="68" height="5" fill="#a8703f" />
          {Array.from({ length: 6 }, (_, i) => <rect key={i} x={19 + i * 10 + (row % 2) * 3} y={shelf - 20 - ((i + row) % 3) * 3} width="8" height={20 + ((i + row) % 3) * 3} rx="1" fill={BOOKS[(i + row * 2) % BOOKS.length]} />)}
        </g>
      ))}
      <path d="M20 136v4M80 136v4" stroke="#7e5230" strokeWidth="7" />
    </>
  ),
  'corner-chair': (
    <>
      <rect x="18" y="52" width="64" height="62" rx="22" fill="#5f9e8f" /><rect x="22" y="94" width="56" height="30" rx="8" fill="#74b7a6" />
      <rect x="4" y="82" width="22" height="46" rx="11" fill="#4f877a" /><rect x="74" y="82" width="22" height="46" rx="11" fill="#4f877a" />
      <rect x="32" y="74" width="36" height="24" rx="8" fill="#f4d58d" />
      <path d="M16 128v10M84 128v10" stroke="#7e5230" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  'corner-tank': (
    <>
      <rect x="10" y="94" width="80" height="44" rx="3" fill="#a8703f" /><path d="M50 98v36" stroke="#7e5230" strokeWidth="2" />
      <rect x="6" y="30" width="88" height="66" rx="5" fill="#bfe9ff" /><rect x="9" y="40" width="82" height="52" fill="#6cc3e8" />
      <path d="M20 92q-6-14 2-24M28 92q6-10 0-20M80 92q-6-12 0-28" fill="none" stroke="#3f9b5a" strokeWidth="4" strokeLinecap="round" />
      <g fill="#ff8a3d"><ellipse cx="42" cy="58" rx="9" ry="6" /><path d="M50 58l9-6v12Z" /></g>
      <g fill="#ffd23f"><ellipse cx="64" cy="76" rx="8" ry="5" /><path d="M57 76l-8-5v10Z" /></g>
      <path d="M9 92h82" stroke="#e8cf9a" strokeWidth="6" /><rect x="6" y="26" width="88" height="8" rx="3" fill="#4a5468" />
    </>
  ),
  'corner-floorlamp': (
    <>
      <path d="M50 46v88" stroke="#6b5a52" strokeWidth="5" /><ellipse cx="50" cy="135" rx="24" ry="5" fill="#6b5a52" />
      <path d="M32 14h36l14 36H18Z" fill="#ffd98a" /><path d="M18 50h64" stroke="#eab45a" strokeWidth="4" strokeLinecap="round" /><path d="M62 52v16" stroke="#9a8a80" /><circle cx="62" cy="70" r="3" fill="#eab45a" />
    </>
  ),
  'corner-guitar': (
    <g transform="rotate(8 50 138)">
      <rect x="45" y="22" width="10" height="68" fill="#7e5230" /><rect x="41" y="8" width="18" height="18" rx="4" fill="#5d3b22" />
      <circle cx="50" cy="88" r="21" fill="#e39a4f" /><circle cx="50" cy="114" r="27" fill="#e39a4f" /><circle cx="50" cy="104" r="10" fill="#5d3b22" />
      <rect x="40" y="122" width="20" height="5" rx="2" fill="#5d3b22" /><path d="M47 24v99M50 24v99M53 24v99" stroke="#fff" strokeWidth="0.8" />
    </g>
  ),
  'corner-cattree': (
    <>
      <rect x="8" y="128" width="84" height="10" rx="4" fill="#c9a07a" />
      <g fill="#e8d3ae"><rect x="22" y="40" width="12" height="90" /><rect x="66" y="82" width="12" height="48" /></g>
      <path d={Array.from({ length: 14 }, (_, i) => `M22 ${48 + i * 6}h12`).join('')} stroke="#c3a678" strokeWidth="1.5" />
      <rect x="50" y="60" width="44" height="30" rx="6" fill="#f0a58f" /><circle cx="72" cy="76" r="10" fill="#8a4f45" />
      <rect x="6" y="32" width="46" height="10" rx="5" fill="#f0a58f" /><path d="M46 42v22" stroke="#9a8a80" /><circle cx="46" cy="68" r="5" fill="#6cc4e8" />
    </>
  ),
  'corner-tv': (
    <>
      <path d="M34 42L24 20M62 42l12-22" stroke="#5d5a66" strokeWidth="3" strokeLinecap="round" />
      <rect x="8" y="40" width="84" height="62" rx="10" fill="#e58a6e" /><rect x="16" y="48" width="54" height="46" rx="8" fill="#bfe3f2" /><path d="M24 58l14-6M24 68l8-3" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <g fill="#fff3dc"><circle cx="81" cy="58" r="5" /><circle cx="81" cy="74" r="5" /></g>
      <rect x="14" y="106" width="72" height="22" rx="3" fill="#a8703f" /><path d="M22 128v10M78 128v10" stroke="#7e5230" strokeWidth="6" />
    </>
  ),
  'corner-fridge': (
    <>
      <rect x="18" y="16" width="64" height="118" rx="16" fill="#ffb3c4" /><path d="M18 60h64" stroke="#e98ba2" strokeWidth="3" />
      <path d="M30 38v12M30 72v22" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="62" cy="34" r="7" fill="#ffe27a" /><rect x="52" y="82" width="18" height="22" rx="2" fill="#fff" transform="rotate(-8 61 93)" /><circle cx="60" cy="82" r="3" fill="#6cc4e8" />
      <path d="M30 134v5M70 134v5" stroke="#b46a7c" strokeWidth="7" />
    </>
  ),
  'corner-fireplace': (
    <>
      <rect x="6" y="52" width="88" height="86" fill="#c9806a" /><path d="M6 70h88M6 88h88M6 106h88M30 52v18M66 52v18M18 70v18M82 70v18M18 106v18M82 106v18" stroke="#e8cdbb" strokeWidth="2" />
      <rect x="0" y="40" width="100" height="14" rx="3" fill="#8a5a3c" /><path d="M26 138v-36a24 24 0 0 1 48 0v36Z" fill="#3d2b2b" />
      <path className="garden-twinkle" d="M50 98q18 20 10 34H40q-8-14 10-34Z" fill="#ff8a3d" /><path d="M50 112q9 12 5 20H45q-4-8 5-20Z" fill="#ffd23f" />
      <path d="M32 134l36-6M32 128l36 6" stroke="#7e5230" strokeWidth="5" strokeLinecap="round" />
      <rect x="20" y="24" width="10" height="16" rx="2" fill="#fff3dc" /><circle cx="25" cy="20" r="4" fill="#ffd23f" /><rect x="66" y="22" width="18" height="18" rx="2" fill="#6cc4e8" />
    </>
  ),
  'corner-piano': (
    <>
      <rect x="6" y="48" width="88" height="86" rx="6" fill="#33323f" /><rect x="14" y="58" width="72" height="30" rx="3" fill="#46455a" />
      <rect x="2" y="94" width="96" height="14" rx="3" fill="#fff" />
      <path d={Array.from({ length: 9 }, (_, i) => `M${12 + i * 10} 94v14`).join('')} stroke="#c9c9d4" strokeWidth="1" />
      {[12, 22, 42, 52, 62, 82].map((x) => <rect key={x} x={x - 3} y="94" width="6" height="8" fill="#22212b" />)}
      <path d="M14 108v30M86 108v30" stroke="#22212b" strokeWidth="7" /><path d="M42 40q8-10 16 0" fill="none" stroke="#f2c14e" strokeWidth="3" /><circle cx="50" cy="42" r="6" fill="#f2c14e" />
    </>
  )
}

export function Lamp({ id, className }: { id: string; className?: string }) {
  return <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="xMidYMin meet">{LAMPS[id]}</svg>
}

export function Corner({ id, className }: { id: string; className?: string }) {
  return <svg className={className} viewBox="0 0 100 140" preserveAspectRatio="xMidYMax meet">{CORNERS[id]}</svg>
}

