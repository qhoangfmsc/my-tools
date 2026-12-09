import type { ReactNode } from 'react'
import type { Effect } from '../../shared/types'
import { BAT, Falling, LionHead, Moon, Pumpkin, SCENES, STAR, Stars } from './effects'
import { GlobeLogo } from './GlobeLogo'

/**
 * Effect-based transition screen. The canvas is 320x180, the destination island on the right;
 * `ride` is the character travelling there (facing right), `drift` are objects drifting backwards behind.
 */
export interface FlightScene {
  /** First part of the sentence, joined with the destination name. */
  verb: string
  background: string
  /** On a dark background the text is white. */
  night?: boolean
  /** Soil and grass colours of the destination island. */
  island: [string, string]
  sky?: ReactNode
  drift?: ReactNode
  ride: ReactNode
}

const CLOUD = 'M12 20a10 10 0 0 1 2-19.8A14 14 0 0 1 40 4a9 9 0 0 1 2 16z'

/** Drifting object: [height, size, seconds per pass, phase offset]. */
const LANES = [[18, 1, 3.2, 0], [62, 0.6, 4.4, 1.5], [150, 0.8, 2.6, 0.9], [40, 0.45, 5, 3.6]] as const

function Drift({ children }: { children: ReactNode }) {
  return LANES.map(([y, scale, seconds, delay]) => (
    <g key={y} className="flight-cloud" style={{ animationDuration: `${seconds}s`, animationDelay: `-${delay}s` }}>
      <g transform={`translate(0 ${y}) scale(${scale})`}>{children}</g>
    </g>
  ))
}

const clouds = (color: string) => <Drift><path d={CLOUD} fill={color} /></Drift>

/** The Globe in the effect's outfit, placed at (x, y) on the canvas. */
function Rider({ effect, x, y, size }: { effect: Effect; x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <GlobeLogo size={size} happy back={SCENES[effect].back} front={SCENES[effect].front} />
    </g>
  )
}

/** Walking or galloping legs: two staggered beats. */
function Leg({ d, color, late }: { d: string; color: string; late?: boolean }) {
  return <path className="flight-step" d={d} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" style={late ? { animationDelay: '-0.36s' } : undefined} />
}

const plane = (
  <g stroke="#479fd8" strokeWidth="2" strokeLinejoin="round">
    <path className="flight-trail" d="M2 98h44" fill="none" strokeLinecap="round" strokeDasharray="3 9" />
    <path d="M104 90l-16 -26h14l27 26z" fill="#ff8fb1" />
    <path d="M66 92l-9 -22h12l17 22z" fill="#ff8fb1" />
    <path d="M60 88h86a14 14 0 0 1 0 28h-66q-14 -2 -20 -28z" fill="#fff" />
    <path d="M108 104l-24 30h15l33 -30z" fill="#ff8fb1" />
    <g fill="#9ed8ff"><circle cx="112" cy="99" r="3.5" /><circle cx="125" cy="99" r="3.5" /><path d="M140 94h7q6 2 7 8h-14z" /></g>
  </g>
)

const lion = (
  <g>
    {[44, 62, 96, 114].map((x, i) => <Leg key={x} d={`M${x} 114v24h7`} color="#8a1c24" late={i % 2 === 1} />)}
    <path d="M24 92q-16-8-14-24" fill="none" stroke="#ffcf4d" strokeWidth="7" strokeLinecap="round" />
    <path d="M22 118V92q30-28 62-8t40-4v38l-13-9-13 9-13-9-13 9-13-9-13 9-13-9z" fill="#e0312e" stroke="#ffcf4d" strokeWidth="3.5" strokeLinejoin="round" />
    <g fill="none" stroke="#ffcf4d" strokeWidth="3" strokeLinecap="round"><path d="M38 98q7 9 14 0M58 96q7 9 14 0M78 100q7 9 14 0" /></g>
    <g transform="translate(82 42) scale(1.05)"><LionHead /></g>
  </g>
)

const rabbit = (
  <g>
    <g fill="#fff" stroke="#c9cfe0" strokeWidth="2">
      <ellipse cx="94" cy="46" rx="8" ry="24" transform="rotate(-24 94 46)" />
      <ellipse cx="113" cy="43" rx="8" ry="24" transform="rotate(-4 113 43)" />
      <circle cx="58" cy="100" r="9" />
      <ellipse cx="86" cy="105" rx="28" ry="23" />
      <circle cx="108" cy="82" r="22" />
    </g>
    <g fill="#ffb3c8">
      <ellipse cx="94" cy="46" rx="3.5" ry="17" transform="rotate(-24 94 46)" />
      <ellipse cx="113" cy="43" rx="3.5" ry="17" transform="rotate(-4 113 43)" />
      <ellipse cx="109" cy="91" rx="5" ry="3.5" />
    </g>
    <g fill="#222a39"><circle cx="113" cy="79" r="3.2" /><circle cx="126" cy="80" r="3" /></g>
    <path d="M122 87q4 4 7 0" fill="none" stroke="#222a39" strokeWidth="2" strokeLinecap="round" />
    <path d="M104 108L146 74" stroke="#a9785a" strokeWidth="4" strokeLinecap="round" />
    <g transform="translate(150 70)">
      <circle r="19" fill="#ffe58a" opacity="0.35" />
      <circle r="17" fill="none" stroke="#3fa66b" strokeWidth="3" />
      <path d={STAR} transform="scale(1.7)" fill="#ef4b3f" stroke="#ffcf4d" strokeWidth="1.4" strokeLinejoin="round" />
    </g>
    <ellipse cx="108" cy="109" rx="8" ry="6" fill="#fff" stroke="#c9cfe0" strokeWidth="2" />
    <path d="M30 140a16 16 0 0 1 8-30a22 22 0 0 1 38-4a24 24 0 0 1 42 2a18 18 0 0 1 24 12a11 11 0 0 1-4 20z" fill="#e6e2ff" transform="translate(0 10)" />
  </g>
)

const bats = (
  <g>
    <g transform="translate(96 84)">
      <g className="scene-flap" fill="#241a33">
        <path d={BAT} transform="scale(3.2)" />
      </g>
      <circle cy="2" r="19" fill="#33284a" />
      <path d="M-15-9l-3-20 15 10zM15-9l3-20-15 10z" fill="#33284a" />
      <g fill="#fff"><circle cx="-3" cy="-2" r="6" /><circle cx="13" cy="-2" r="6" /></g>
      <g fill="#222a39"><circle cx="-1" cy="-1" r="3" /><circle cx="15" cy="-1" r="3" /></g>
      <path d="M-3 9q8 7 16 0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M0 11l2 6 3-5zM7 12l3 5 2-6z" fill="#fff" />
    </g>
    {/* A bat clutching a pumpkin basket. */}
    <path d="M90 102l-4 14M102 102l4 14" stroke="#241a33" strokeWidth="2.5" />
    <g transform="translate(76 113)"><Pumpkin /></g>
  </g>
)

const reindeer = (
  <g>
    {/* Sleigh carrying Globe. */}
    <Rider effect="noel" x={24} y={66} size={44} />
    <path d="M8 90q4 34 22 34h40q14 0 14-24q-10 8-24 6H30q-12-2-22-16z" fill="#e0312e" stroke="#ffcf4d" strokeWidth="3" strokeLinejoin="round" />
    <path d="M12 138h66q14 0 14-14M30 124v14M62 124v14" fill="none" stroke="#ffcf4d" strokeWidth="4" strokeLinecap="round" />
    <path d="M80 106q16 14 38 0" fill="none" stroke="#ffcf4d" strokeWidth="2" />
    <Leg d="M116 112l-3 24" color="#8a5a3b" />
    <Leg d="M128 114l1 23" color="#a9714a" late />
    <Leg d="M144 114l-1 23" color="#8a5a3b" late />
    <Leg d="M154 110l4 25" color="#a9714a" />
    <path d="M108 100l-8-8" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
    <ellipse cx="134" cy="106" rx="28" ry="16" fill="#b97f52" />
    <path d="M150 104l10-24" stroke="#b97f52" strokeWidth="15" strokeLinecap="round" />
    <path d="M158 66l-6-20-10-6M153 52l7-12M167 66l8-18 11-4M174 50l-2-13" fill="none" stroke="#7a4b33" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="166" cy="76" rx="16" ry="13" fill="#b97f52" />
    <ellipse cx="152" cy="68" rx="8" ry="4" fill="#a9714a" transform="rotate(25 152 68)" />
    <circle cx="167" cy="73" r="2.8" fill="#222a39" />
    <circle cx="182" cy="79" r="5.5" fill="#ef3b36" />
    <path d="M146 92q8 8 18 2" fill="none" stroke="#e0312e" strokeWidth="5" strokeLinecap="round" />
    <circle cx="156" cy="98" r="3.5" fill="#ffd633" />
  </g>
)

const sled = (
  <g>
    <path className="flight-trail" d="M4 122h34M12 132h30M0 112h24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="3 9" />
    <g transform="rotate(-6 96 110)">
      <Rider effect="snow" x={60} y={50} size={72} />
      <path d="M46 116h100" stroke="#c4884f" strokeWidth="10" strokeLinecap="round" />
      <path d="M60 120v14M126 120v14M40 134h108q18 0 16-18" fill="none" stroke="#8a5a3b" strokeWidth="5" strokeLinecap="round" />
    </g>
  </g>
)

const snowfall = <Falling count={34} color="#fff" />

export const FLIGHTS: Record<Effect, FlightScene> = {
  none: {
    verb: 'Đang bay tới', background: 'linear-gradient(#cfe6fd, #f5f6f8 85%)', island: ['#d9b48f', '#8fd694'],
    drift: clouds('#fff'), ride: plane
  },
  'lunar-new-year': {
    verb: 'Đang múa lân tới', background: 'linear-gradient(#ffd9a8, #fff7e6 85%)', island: ['#d9a066', '#e9c46a'],
    sky: <Falling count={30} color="#ffc61a" petal />, drift: clouds('#fff'), ride: lion
  },
  'mid-autumn': {
    verb: 'Đang rước đèn tới', background: 'linear-gradient(#263468, #8d7fc0 90%)', night: true, island: ['#8a7a9e', '#6fae8f'],
    sky: <><Stars height="100%" /><Moon className="top-[8%] right-[8%] size-24" color="#ffe58a" /></>,
    drift: clouds('#b8b0e0'), ride: rabbit
  },
  halloween: {
    verb: 'Dơi đang đưa bạn tới', background: 'linear-gradient(#3d2a66, #e8955a)', night: true, island: ['#4b3a63', '#7d6a99'],
    sky: <Moon className="top-[8%] right-[8%] size-24" color="#ffd97a" />,
    drift: <Drift><path d={BAT} fill="#241a33" transform="translate(24 12)" /></Drift>, ride: bats
  },
  noel: {
    verb: 'Tuần lộc đang chở bạn tới', background: 'linear-gradient(#1f3c62, #8fbcd9 90%)', night: true, island: ['#b9cfe0', '#fff'],
    sky: <><Stars height="100%" />{snowfall}</>, ride: reindeer
  },
  snow: {
    verb: 'Đang trượt tuyết tới', background: 'linear-gradient(#a9cdea, #f3faff 85%)', island: ['#a9c8e0', '#fff'],
    sky: snowfall, drift: clouds('#fff'), ride: sled
  }
}
