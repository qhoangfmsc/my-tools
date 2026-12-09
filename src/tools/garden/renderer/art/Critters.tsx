/** Small animals with their own shapes, not drawn from the same mould as dogs and cats. 120×100 frame, feet touching the bottom. */
import type { Mood } from '../../shared/pet'

const INK = '#3d2c29'

const sleepy = (
  <g fill="#fff" stroke="#5b6bb5" strokeWidth="2.5" paintOrder="stroke" fontWeight="900">
    {[[52, 52, 10], [62, 42, 13], [74, 30, 16]].map(([x, y, size], i) => (
      <text key={i} className="garden-z" x={x} y={y} fontSize={size} style={{ animationDelay: `${i * 0.7}s` }}>z</text>
    ))}
  </g>
)

/* ---------- Hamster ---------- */

const FUR = '#eaa85e'
const FUR_DARK = '#c47f3a'
const CREAM = '#fff3e0'
const PAW = '#ffc2b4'

const openEyes = <g>{[48, 72].map((x) => <g key={x}><circle cx={x} cy="66" r="4" fill={INK} /><circle cx={x + 1.3} cy="64.6" r="1.4" fill="#fff" /></g>)}</g>
const lids = (happy?: boolean) => <path d={happy ? 'M43 68q5-7 10 0M67 68q5-7 10 0' : 'M43 65q5 6 10 0M67 65q5 6 10 0'} stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />

function HamsterFront({ eyes, stuffed }: { eyes: React.ReactNode; stuffed?: boolean }) {
  return (
    <>
      <g fill={FUR}><circle cx="39" cy="52" r="10" /><circle cx="81" cy="52" r="10" /></g>
      <g fill={PAW}><circle cx="39" cy="52" r="5" /><circle cx="81" cy="52" r="5" /></g>
      <ellipse cx="60" cy="73" rx="30" ry="25" fill={FUR} />
      <path d="M60 49q9 12 6 26h-12q-3-14 6-26Z" fill={CREAM} />
      <ellipse cx="60" cy="85" rx="18" ry="12" fill={CREAM} />
      <g fill={CREAM}><ellipse cx="45" cy="78" rx={stuffed ? 17 : 13} ry={stuffed ? 14 : 11} /><ellipse cx="75" cy="78" rx={stuffed ? 17 : 13} ry={stuffed ? 14 : 11} /></g>
      {eyes}
      <ellipse cx="60" cy="73" rx="3.2" ry="2.4" fill="#f2808c" />
      <path d="M60 75v3M56 78q2 3 4 0q2 3 4 0" stroke={INK} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <g fill="#ff9aa8" opacity="0.55"><ellipse cx="42" cy="76" rx="4.5" ry="3" /><ellipse cx="78" cy="76" rx="4.5" ry="3" /></g>
      <path d="M40 78l-14-2M40 82l-13 3M80 78l14-2M80 82l13 3" stroke={FUR_DARK} strokeWidth="1" strokeLinecap="round" />
      <g fill={PAW}><ellipse cx="47" cy="96" rx="8" ry="4" /><ellipse cx="73" cy="96" rx="8" ry="4" /></g>
    </>
  )
}

function HamsterRunning() {
  return (
    <>
      <path d="M60 52L34 98M60 52l26 46M26 98h68" stroke="#8d9aab" strokeWidth="4" strokeLinecap="round" fill="none" />
      <g className="garden-spin" style={{ transformOrigin: '60px 52px' }} stroke="#7cc6e8" fill="none">
        <circle cx="60" cy="52" r="42" strokeWidth="6" />
        {[0, 45, 90, 135].map((turn) => <path key={turn} d="M18 52h84" strokeWidth="2" transform={`rotate(${turn} 60 52)`} />)}
        <circle cx="60" cy="52" r="36" strokeWidth="2" strokeDasharray="3 8" />
      </g>
      <g className="garden-nod">
        <g fill={PAW}><ellipse cx="50" cy="87" rx="4" ry="6" transform="rotate(35 50 87)" /><ellipse cx="72" cy="87" rx="4" ry="6" transform="rotate(-35 72 87)" /></g>
        <ellipse cx="64" cy="76" rx="22" ry="14" fill={FUR} />
        <ellipse cx="62" cy="82" rx="15" ry="7" fill={CREAM} />
        <circle cx="85" cy="76" r="3.5" fill={FUR} />
        <circle cx="45" cy="72" r="13" fill={FUR} />
        <circle cx="50" cy="60" r="6" fill={FUR} /><circle cx="50" cy="60" r="3" fill={PAW} />
        <ellipse cx="39" cy="77" rx="9" ry="7" fill={CREAM} />
        <circle cx="39" cy="69" r="2.8" fill={INK} /><circle cx="39.8" cy="68" r="1" fill="#fff" />
        <circle cx="32" cy="74" r="2.2" fill="#f2808c" />
      </g>
    </>
  )
}

const seed = (
  <g transform="translate(60 85)">
    <path d="M0-12q10 12 0 22q-10-10 0-22Z" fill="#4a3a36" />
    <path d="M0-9v16M-3-3q1 7 2 11M3-3q-1 7-2 11" stroke="#e9ddd2" strokeWidth="1" fill="none" />
    <g fill={PAW}><ellipse cx="-8" cy="3" rx="5" ry="4" /><ellipse cx="8" cy="3" rx="5" ry="4" /></g>
  </g>
)

function Hamster({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'play':
      return <HamsterRunning />
    case 'eat':
      return <><HamsterFront eyes={lids(true)} stuffed /><g className="garden-nod">{seed}</g></>
    case 'groom':
      return (
        <>
          <HamsterFront eyes={lids()} />
          <g className="garden-nod" fill={PAW} stroke={FUR_DARK} strokeWidth="1"><ellipse cx="44" cy="76" rx="6" ry="8" /><ellipse cx="76" cy="76" rx="6" ry="8" /></g>
        </>
      )
    case 'sleep':
      return (
        <>
          <g className="garden-breathe">
            <ellipse cx="66" cy="80" rx="32" ry="18" fill={FUR} />
            <ellipse cx="62" cy="91" rx="20" ry="6" fill={CREAM} />
            <circle cx="97" cy="86" r="4" fill={FUR} />
          </g>
          <circle cx="42" cy="81" r="16" fill={FUR} />
          <circle cx="46" cy="66" r="7" fill={FUR} /><circle cx="46" cy="66" r="3.5" fill={PAW} />
          <ellipse cx="36" cy="87" rx="11" ry="8" fill={CREAM} />
          <path d="M33 79q4 4 8 0" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="28" cy="85" r="2.4" fill="#f2808c" />
          {sleepy}
        </>
      )
    case 'watch':
      return (
        <>
          <g fill={FUR}><circle cx="39" cy="52" r="10" /><circle cx="81" cy="52" r="10" /></g>
          <ellipse cx="60" cy="74" rx="30" ry="25" fill={FUR} />
          <path d="M60 50q8 18 0 40q-8-22 0-40Z" fill={FUR_DARK} opacity="0.55" />
          <circle cx="60" cy="92" r="5" fill={CREAM} />
          <g fill={PAW}><ellipse cx="45" cy="96" rx="7" ry="4" /><ellipse cx="75" cy="96" rx="7" ry="4" /></g>
        </>
      )
    default:
      return <><HamsterFront eyes={openEyes} /><g fill={PAW}><ellipse cx="54" cy="87" rx="4" ry="5" /><ellipse cx="66" cy="87" rx="4" ry="5" /></g></>
  }
}

/* ---------- Parrot ---------- */

const GREEN = '#52c06a'
const GREEN_DARK = '#35934f'
const LIME = '#c8ec74'

function Perch() {
  return (
    <>
      <path d="M60 86v11" stroke="#8c5a2b" strokeWidth="6" />
      <ellipse cx="60" cy="97" rx="22" ry="4" fill="#8c5a2b" />
      <path d="M26 86h68" stroke="#b5793f" strokeWidth="7" strokeLinecap="round" />
    </>
  )
}

const feathers = (
  <g>
    <path d="M56 78l-4 22q6 2 9-3l3-19Z" fill="#3f9fe0" />
    <path d="M64 78l8 20q-6 3-9-2l-5-18Z" fill="#ef5b52" />
  </g>
)

function Parrot({ eyes, back, head = '' }: { eyes?: 'open' | 'shut' | 'happy'; back?: boolean; head?: string }) {
  return (
    <>
      {!back && feathers}
      <ellipse cx="60" cy="64" rx="20" ry="24" fill={GREEN} />
      {!back && <ellipse cx="60" cy="70" rx="12" ry="16" fill={LIME} />}
      <g fill={GREEN_DARK}>
        <path d="M43 52q-12 18 0 34q10-12 8-32Z" />
        <path d="M77 52q12 18 0 34q-10-12-8-32Z" />
      </g>
      <g transform={head}>
        <path d="M60 22q-2-14 8-16q-4 8 0 14M58 22q-10-8-8-14q8 4 12 12" fill="#ffcf3f" />
        <circle cx="60" cy="37" r="18" fill={GREEN} />
        {!back && (
          <>
            <path d="M45 30q15-16 30 0q-15-5-30 0Z" fill="#ffcf3f" />
            {[51, 69].map((x) => (
              <g key={x}>
                {eyes === 'open'
                  ? <><circle cx={x} cy="35" r="5.5" fill="#fff" /><circle cx={x} cy="35" r="3" fill={INK} /><circle cx={x + 1} cy="34" r="1" fill="#fff" /></>
                  : <path d={eyes === 'happy' ? `M${x - 4} 37q4-6 8 0` : `M${x - 4} 34q4 5 8 0`} stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />}
              </g>
            ))}
            <path d="M52 40q8-7 16 0q0 14-9 17q3-5 1-9q-7-1-8-8Z" fill="#ffa52e" />
            <g fill="#ff8f8f" opacity="0.7"><ellipse cx="46" cy="44" rx="4" ry="3" /><ellipse cx="74" cy="44" rx="4" ry="3" /></g>
          </>
        )}
      </g>
      {back && feathers}
      <path d="M50 84v5M54 84v5M66 84v5M70 84v5" stroke="#f08c2e" strokeWidth="3" strokeLinecap="round" />
    </>
  )
}

function Bird({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'play':
      return (
        <>
          <g className="garden-swing" style={{ transformOrigin: '60px -8px' }}>
            <path d="M32-8v94M88-8v94" stroke="#a9805a" strokeWidth="2" />
            <path d="M28 87h64" stroke="#b5793f" strokeWidth="6" strokeLinecap="round" />
            <Parrot eyes="happy" />
          </g>
          <g fill="#ff6f9c" fontWeight="900" fontSize="15">
            <text className="garden-z" x="100" y="40">♪</text>
            <text className="garden-z" x="14" y="52" style={{ animationDelay: '1.4s' }}>♫</text>
          </g>
        </>
      )
    case 'eat':
      return (
        <>
          <Perch />
          <g className="garden-nod"><Parrot eyes="happy" head="rotate(24 60 52)" /></g>
          <g fill="#a9693a"><circle cx="84" cy="73" r="4" /><circle cx="91" cy="72" r="4" /><circle cx="88" cy="68" r="4" /></g>
          <path d="M76 74h24l-4 11H80Z" fill="#6bb7e0" />
        </>
      )
    case 'groom':
      return <><Perch /><Parrot eyes="shut" head="rotate(-30 60 54)" /></>
    case 'sleep':
      return (
        <>
          <Perch />
          <g className="garden-breathe"><Parrot eyes="shut" head="translate(0 8)" /></g>
          {sleepy}
        </>
      )
    case 'watch':
      return <><Perch /><Parrot back /></>
    default:
      return <><Perch /><Parrot eyes="open" /></>
  }
}

export const CRITTERS: Record<string, (props: { mood: Mood }) => React.ReactNode> = {
  'pet-hamster': Hamster,
  'pet-bird': Bird
}
