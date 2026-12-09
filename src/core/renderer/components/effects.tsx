import { useMemo, type ReactNode } from 'react'
import type { Effect } from '../../shared/types'
import { breath, cycle, times, type Painter } from '../motion/canvas'
import { MotionCanvas } from '../motion/MotionCanvas'

/**
 * Home page greeting scene. `back` and `front` are costumes drawn behind and in front of the Globe,
 * in the same coordinate system as GlobeLogo: a sphere centred at (110, 100) with radius 68, drawn overflowing.
 */
export interface Scene {
  label: string
  title: string
  sky: string
  backdrop: ReactNode
  back?: ReactNode
  front?: ReactNode
}

const CLOUD = 'M12 20a10 10 0 0 1 2-19.8A14 14 0 0 1 40 4a9 9 0 0 1 2 16z'
export const STAR = 'M0-10L2.9-3.1 10-3.1 4.3 1.5 6.4 8.6 0 4.4-6.4 8.6-4.3 1.5-10-3.1-2.9-3.1z'

/** Decorative shape placed by position class. */
function Art({ box, className, children }: { box: string; className: string; children: ReactNode }) {
  return <svg viewBox={box} className={`absolute overflow-visible ${className}`} aria-hidden>{children}</svg>
}

function Hills({ far, near }: { far: string; near: string }) {
  return (
    <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[60px] w-full" aria-hidden>
      <path d="M0 34Q70 2 160 30T330 22Q370 14 400 24V60H0z" fill={far} />
      <path d="M0 48Q90 26 200 46T400 40V60H0z" fill={near} />
    </svg>
  )
}

function Clouds() {
  return [[14, 1, 38, 4], [58, 0.7, 52, 30]].map(([top, scale, seconds, delay]) => (
    <svg key={top} viewBox="0 0 50 22" className="scene-cloud absolute left-0 h-[22px] w-[50px]" aria-hidden
      style={{ top, scale: `${scale}`, animationDuration: `${seconds}s`, animationDelay: `-${delay}s` }}>
      <path d={CLOUD} fill="#fff" />
    </svg>
  ))
}

/** Particles falling the full height of the frame: snow, petals. Positions are computed from the index so they do not change between renders. */
function falling(count: number, color: string, petal?: boolean): Painter {
  const items = times(count, (i) => ({ x: ((i * 37 + 5) % 100) / 100, size: 3 + (i % 3) * 1.5, seconds: 5 + (i % 5), offset: ((i * 1.3) % 9) / (5 + (i % 5)) }))
  return (g, t, { width, height }) => {
    g.fillStyle = color
    for (const item of items) {
      const p = cycle(t, item.seconds, item.offset)
      g.save()
      g.translate(item.x * width + 20 * p, p * (height + 17) - 8)
      g.rotate(p * 4.5)
      g.beginPath()
      g.ellipse(0, 0, item.size / 2, (petal ? item.size * 1.5 : item.size) / 2, 0, 0, Math.PI * 2)
      g.fill()
      g.restore()
    }
  }
}

export function Falling({ count, color, petal }: { count: number; color: string; petal?: boolean }) {
  const painters = useMemo(() => [falling(count, color, petal)], [count, color, petal])
  return <MotionCanvas painters={painters} />
}

/** `height`: a number is a band of stars at the top (pixels), a string spreads across the whole frame. */
function starry(height: number | string): Painter {
  const items = times(14, (i) => ({ x: ((i * 29 + 8) % 96) / 100, i }))
  return (g, t, box) => {
    g.fillStyle = '#fff6c8'
    for (const { x, i } of items) {
      const y = typeof height === 'number' ? ((i * 23) % height) + 6 : (((i * 23) % 90) + 4) / 100 * box.height
      g.globalAlpha = 1 - 0.45 * breath(t + (i % 4) * 0.5, 1.8)
      g.beginPath()
      g.arc(x * box.width + 1.5, y + 1.5, 1.5, 0, Math.PI * 2)
      g.fill()
    }
  }
}

export function Stars({ height = 80 }: { height?: number | string }) {
  const painters = useMemo(() => [starry(height)], [height])
  return <MotionCanvas painters={painters} />
}

function Tree({ className, pine, leaves = '#4fb477' }: { className: string; pine?: boolean; leaves?: string }) {
  return (
    <Art box="0 0 40 56" className={className}>
      <path d="M20 56V34" stroke="#a9785a" strokeWidth="5" strokeLinecap="round" />
      {pine
        ? <path d="M6 40L20 4l14 36z" fill={leaves} stroke={leaves} strokeWidth="5" strokeLinejoin="round" />
        : <><circle cx="20" cy="22" r="17" fill="#6cc779" /><circle cx="13" cy="16" r="5" fill="#9fe0a3" /></>}
    </Art>
  )
}

function Sun() {
  return (
    <Art box="0 0 80 80" className="top-2 right-3 size-[68px]">
      <g className="scene-rays" stroke="#ffc94d" strokeWidth="5" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => <path key={i} d="M40 5v7" transform={`rotate(${i * 45} 40 40)`} />)}
      </g>
      <circle cx="40" cy="40" r="22" fill="#ffd966" />
      <g stroke="#9a6412" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M29 38q4 -5 8 0M43 38q4 -5 8 0M33 47q7 7 14 0" />
      </g>
      <g fill="#ff9f80" opacity="0.7"><circle cx="27" cy="46" r="3.5" /><circle cx="53" cy="46" r="3.5" /></g>
    </Art>
  )
}

export function Moon({ className, color }: { className: string; color: string }) {
  return (
    <Art box="0 0 60 60" className={className}>
      <circle cx="30" cy="30" r="29" fill={color} opacity="0.25" />
      <circle cx="30" cy="30" r="22" fill={color} />
      <g fill="#000" opacity="0.07"><circle cx="21" cy="23" r="6" /><circle cx="38" cy="36" r="8" /><circle cx="36" cy="18" r="3" /></g>
    </Art>
  )
}

/* ---------- Tet ---------- */

function Firework({ className, color, delay }: { className: string; color: string; delay: number }) {
  return (
    <Art box="-30 -30 60 60" className={className}>
      <g className="scene-burst" style={{ animationDelay: `-${delay}s` }} stroke={color} strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: 10 }, (_, i) => <path key={i} d="M0-12V-24M0-29v.1" transform={`rotate(${i * 36})`} />)}
      </g>
    </Art>
  )
}

function Firecrackers({ className }: { className: string }) {
  return (
    <Art box="0 0 30 90" className={`scene-swing ${className}`}>
      <path d="M15 0V74" stroke="#b8860b" strokeWidth="2" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i % 2 ? 15 : 5} y={10 + i * 6} width="10" height="14" rx="2" fill="#e0312e" stroke="#ffcf4d" strokeWidth="1.2"
          transform={`rotate(${i % 2 ? -32 : 32} 15 ${10 + i * 6})`} />
      ))}
      <path d="M15 74l3 7 7 2-6 3 1 6-5-4-5 4 1-6-6-3 7-2z" fill="#ffcf4d" />
    </Art>
  )
}

/** A yellow apricot-blossom branch hanging from the top corner. */
function Blossom() {
  return (
    <Art box="0 0 130 70" className="top-0 right-0 h-[70px] w-[130px]">
      <path d="M132 6Q90 10 66 30T20 44M90 18q-4 18-18 28M110 10q0 20 8 34" fill="none" stroke="#7a4b33" strokeWidth="3.5" strokeLinecap="round" />
      {[[22, 44, 1], [48, 36, 0.8], [66, 30, 1.1], [72, 48, 0.8], [90, 18, 1], [118, 44, 0.9], [112, 14, 0.7]].map(([x, y, s]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-5" rx="3.8" ry="5" fill="#ffd633" transform={`rotate(${a})`} />)}
          <circle r="2.5" fill="#e8861c" />
        </g>
      ))}
    </Art>
  )
}

/** A lion head facing front, centre (40, 40). */
export function LionHead() {
  return (
    <>
      <circle cx="40" cy="40" r="30" fill="#fff" />
      <circle cx="40" cy="38" r="27" fill="#e0312e" />
      <circle cx="12" cy="30" r="9" fill="#ffcf4d" /><circle cx="68" cy="30" r="9" fill="#ffcf4d" />
      <path d="M40 12l5-12 -10 0z" fill="#ffcf4d" /><circle cx="40" cy="18" r="6" fill="#cfeeff" stroke="#ffcf4d" strokeWidth="2.5" />
      <g fill="#fff" stroke="#ffcf4d" strokeWidth="3"><circle cx="28" cy="34" r="9" /><circle cx="52" cy="34" r="9" /></g>
      <g fill="#222a39"><circle cx="29" cy="35" r="4.5" /><circle cx="51" cy="35" r="4.5" /></g>
      <ellipse cx="40" cy="47" rx="9" ry="6" fill="#3fa66b" />
      <path d="M18 54q22 -8 44 0q-6 20-22 20t-22-20z" fill="#7a1f2b" stroke="#ffcf4d" strokeWidth="3" strokeLinejoin="round" />
      <path d="M26 54l4 7 4-8zM46 53l4 8 4-7z" fill="#fff" />
      <path d="M17 55q-6 8-2 16M63 55q6 8 2 16" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </>
  )
}

/** A lion head with a cloth body behind. */
function Lion() {
  return (
    <Art box="0 0 90 80" className="scene-dance right-2 bottom-1 h-[80px] w-[90px]">
      <path d="M62 46q24-6 28 14l-6 18-8-10-8 10-8-10z" fill="#e0312e" stroke="#ffcf4d" strokeWidth="3" strokeLinejoin="round" />
      <LionHead />
    </Art>
  )
}

const lunarNewYear: Scene = {
  label: 'Tết',
  title: 'Năm mới vui nhé!',
  sky: 'from-[#ffd9a8] to-[#fff4dc]',
  backdrop: (
    <>
      <Firework className="top-1 left-[52%] size-14" color="#ef4b3f" delay={0} />
      <Firework className="top-9 left-[68%] size-11" color="#f0a017" delay={0.8} />
      <Firework className="top-0 left-[2%] size-12" color="#e8619a" delay={1.5} />
      <Hills far="#f6c98a" near="#e9a566" />
      <Blossom />
      <Firecrackers className="top-0 right-[17%] h-[90px] w-[30px]" />
      <Falling count={12} color="#ffcf33" petal />
      <Lion />
    </>
  ),
  front: (
    <>
      {/* Red ao dai with gold trim, a stand collar and a crossed front flap. */}
      <path d="M47 130Q78 128 96 138h28q18-10 49-8q-6 26-27 41l12 21q-48 8-96 0l12-21q-21-15-27-41z" fill="#e0312e" stroke="#a51d24" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M95 135q15 8 30 0l-1 11q-14 8-28 0z" fill="#e0312e" stroke="#ffcf4d" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M110 150q8 12 30 10l3 28" fill="none" stroke="#ffcf4d" strokeWidth="2.5" strokeLinecap="round" />
      <g fill="#ffcf4d"><circle cx="116" cy="157" r="2.6" /><circle cx="129" cy="161" r="2.6" /><circle cx="84" cy="168" r="6" /><circle cx="68" cy="146" r="3.5" /></g>
      {/* Traditional turban hat. */}
      <path d="M52 68C40 6 180 6 168 68C140 42 80 42 52 68z" fill="#e0312e" stroke="#a51d24" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M55 55q55-34 110 0M62 40q48-26 96 0" fill="none" stroke="#ffcf4d" strokeWidth="3" strokeLinecap="round" />
    </>
  )
}

/* ---------- Trung thu ---------- */

function Lantern({ className, color, delay }: { className: string; color: string; delay: number }) {
  return (
    <Art box="0 0 30 70" className={`scene-swing ${className}`}>
      <g style={{ animationDelay: `-${delay}s` }}>
        <path d="M15 0v20" stroke="#ffe9a8" strokeWidth="1.5" />
        <ellipse cx="15" cy="36" rx="14" ry="16" fill={color} />
        <path d="M15 20c-10 8-10 24 0 32c10-8 10-24 0-32" fill="none" stroke="#ffe9a8" strokeWidth="1.5" />
        <path d="M9 21h12M9 51h12" stroke="#ffcf4d" strokeWidth="4" strokeLinecap="round" />
        <path d="M15 53v14M11 53v9M19 53v9" stroke="#ffcf4d" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </Art>
  )
}

const midAutumn: Scene = {
  label: 'Trung thu',
  title: 'Trung thu vui nhé!',
  sky: 'from-[#2b3a73] to-[#8d7fc0]',
  backdrop: (
    <>
      <Stars />
      <Moon className="top-1 right-3 size-[84px]" color="#ffe58a" />
      <Hills far="#4d6a8f" near="#39567a" />
      <Lantern className="top-0 left-[56%] h-[70px] w-[30px]" color="#ef4b3f" delay={0} />
      <Lantern className="top-0 left-[68%] h-[54px] w-[24px]" color="#f0a017" delay={1} />
      <Lantern className="top-0 left-[3%] h-[48px] w-[20px]" color="#e8619a" delay={2} />
      {/* Mid-autumn mooncake tray. */}
      <Art box="0 0 80 40" className="right-3 bottom-2 h-[40px] w-[80px]">
        <ellipse cx="40" cy="33" rx="40" ry="7" fill="#b9853f" />
        {[[22, 24], [56, 24], [39, 29]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <ellipse rx="15" ry="9" fill="#d98a2b" /><ellipse cy="-3" rx="15" ry="8" fill="#f0ac45" />
            <path d="M-7-3h14M0-8v10" stroke="#b36a17" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ))}
      </Art>
      <Lantern className="top-0 right-[22%] h-[84px] w-[34px]" color="#ef4b3f" delay={1.6} />
    </>
  ),
  front: (
    <>
      {/* Jade rabbit ears. */}
      <g fill="#fff" stroke="#c9cfe0" strokeWidth="2.5">
        <ellipse cx="84" cy="22" rx="13" ry="34" transform="rotate(-14 84 22)" />
        <ellipse cx="136" cy="22" rx="13" ry="34" transform="rotate(14 136 22)" />
      </g>
      <g fill="#ffb3c8">
        <ellipse cx="84" cy="22" rx="6" ry="24" transform="rotate(-14 84 22)" />
        <ellipse cx="136" cy="22" rx="6" ry="24" transform="rotate(14 136 22)" />
      </g>
      <path d="M60 58q50-32 100 0" fill="none" stroke="#e0312e" strokeWidth="7" strokeLinecap="round" />
      {/* Star lantern. */}
      <path d="M154 180L170 124" stroke="#a9785a" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(170 120)">
        <circle r="22" fill="none" stroke="#3fa66b" strokeWidth="4" />
        <path d={STAR} transform="scale(2.2)" fill="#ef4b3f" stroke="#ffcf4d" strokeWidth="1.4" strokeLinejoin="round" />
        <circle r="5" fill="#ffe58a" />
      </g>
    </>
  )
}

/* ---------- Halloween ---------- */

export function Pumpkin() {
  return (
    <>
      <ellipse cx="9" cy="20" rx="10" ry="14" fill="#f07c1a" /><ellipse cx="31" cy="20" rx="10" ry="14" fill="#f07c1a" />
      <ellipse cx="20" cy="20" rx="13" ry="15.5" fill="#ff9229" />
      <path d="M20 6q0-6 6-7" fill="none" stroke="#3f8f4a" strokeWidth="4" strokeLinecap="round" />
      <path d="M10 17l4-6 4 6zM22 17l4-6 4 6zM8 23q5 4 8 1l2 3 3-3 3 3q3-1 8-4q-4 11-12 11T8 23z" fill="#4a2408" />
    </>
  )
}

export const BAT = 'M0-6l3-5 2 6q9-8 19-3q-6 2-6 9q-5-4-8 1q-4-3-6 4q-1 2-4 2t-4-2q-2-7-6-4q-3-5-8-1q0-7-6-9q10-5 19 3l2-6z'

function Bat({ className, delay }: { className: string; delay: number }) {
  return (
    <Art box="-24 -12 48 24" className={`scene-flit ${className}`}>
      <g style={{ animationDelay: `-${delay}s` }} className="scene-flap" fill="#241a33">
        <path d={BAT} />
      </g>
    </Art>
  )
}

const halloween: Scene = {
  label: 'Halloween',
  title: 'Trick or treat!',
  sky: 'from-[#4a3376] to-[#f0a05a]',
  backdrop: (
    <>
      <Moon className="top-1 right-3 size-[72px]" color="#ffd97a" />
      <Bat className="top-4 left-[54%] h-[20px] w-[40px]" delay={0} />
      <Bat className="top-12 left-[68%] h-[14px] w-[28px]" delay={1.2} />
      <Bat className="top-2 left-[3%] h-[14px] w-[28px]" delay={2.1} />
      <Hills far="#4b3a63" near="#33284a" />
      {/* A little floating ghost. */}
      <Art box="0 0 30 38" className="scene-bob top-[52px] left-[62%] h-[38px] w-[30px]">
        <path d="M2 36V15a13 13 0 0 1 26 0v21l-5-4-4 5-4-5-4 5-4-5z" fill="#fff" opacity="0.92" />
        <g fill="#33284a"><ellipse cx="11" cy="15" rx="2.5" ry="3.5" /><ellipse cx="20" cy="15" rx="2.5" ry="3.5" /><ellipse cx="15.5" cy="23" rx="3" ry="4" /></g>
      </Art>
      {/* Tombstone. */}
      <Art box="0 0 30 36" className="right-[20%] bottom-4 h-[36px] w-[30px]">
        <path d="M3 36V14a12 12 0 0 1 24 0v22z" fill="#a8a3b8" />
        <path d="M10 15h10M15 10v14" stroke="#6b6680" strokeWidth="3" strokeLinecap="round" />
      </Art>
      <Art box="0 0 40 36" className="right-14 bottom-2 h-[34px] w-[38px]"><Pumpkin /></Art>
      <Art box="0 0 40 36" className="right-2 bottom-2 h-[50px] w-[56px]"><Pumpkin /></Art>
    </>
  ),
  back: (
    // Vampire cape with a raised collar.
    <>
      <path d="M60 80Q34 110 22 182l30-10 20 18 38-14 38 14 20-18 30 10Q186 110 160 80z" fill="#2b2140" strokeLinejoin="round" />
      <path d="M72 150L26 66q34 6 52 34zM148 150l46-84q-34 6-52 34z" fill="#a3203a" stroke="#2b2140" strokeWidth="6" strokeLinejoin="round" />
    </>
  ),
  front: (
    <>
      <path d="M48 74C40 6 180 6 172 74C162 54 146 48 130 52L110 72L90 52C74 48 58 54 48 74z" fill="#241a33" />
      <path d="M74 38q16-12 34-10" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="5" strokeLinecap="round" />
      <path d="M100 112l4 12 4-11zM112 113l4 11 4-12z" fill="#fff" />
      <path d="M110 160l-18-9v18zM110 160l18-9v18z" fill="#a3203a" /><circle cx="110" cy="160" r="5" fill="#7a1128" />
      {/* Pumpkin trick-or-treat basket. */}
      <path d="M158 144q18-36 36 0" fill="none" stroke="#241a33" strokeWidth="4" />
      <g fill="#e8619a"><circle cx="166" cy="142" r="7" /></g>
      <circle cx="180" cy="139" r="8" fill="#6cc779" /><circle cx="190" cy="144" r="6" fill="#ffd633" />
      <g transform="translate(150 141) scale(1.1)"><Pumpkin /></g>
    </>
  )
}

/* ---------- Christmas ---------- */

const noel: Scene = {
  label: 'Giáng sinh',
  title: 'Giáng sinh an lành!',
  sky: 'from-[#24466e] to-[#8fbcd9]',
  backdrop: (
    <>
      <Stars />
      <Hills far="#dcecf7" near="#fff" />
      <Tree pine leaves="#2f7d57" className="right-[22%] bottom-4 h-[50px] w-[36px]" />
      {/* Christmas tree with lights and a star. */}
      <Art box="0 0 80 110" className="right-6 bottom-2 h-[118px] w-[86px]">
        <rect x="34" y="94" width="12" height="14" rx="2" fill="#a9785a" />
        <path d="M40 12L62 44H52L68 68H57L76 96H4L23 68H12L28 44H18z" fill="#2f8f5b" stroke="#2f8f5b" strokeWidth="5" strokeLinejoin="round" />
        {[[40, 30, '#ffd633'], [32, 46, '#ef4b3f'], [50, 54, '#7fd4ff'], [28, 68, '#ffd633'], [44, 74, '#ef4b3f'], [60, 86, '#ffd633'], [20, 88, '#7fd4ff'], [40, 90, '#ff9ad0']].map(([x, y, color], i) => (
          <circle key={i} cx={x} cy={y} r="3.8" fill={color as string} className="scene-twinkle" style={{ animationDelay: `-${(i % 3) * 0.6}s` }} />
        ))}
        <path d={STAR} transform="translate(40 8) scale(1.1)" fill="#ffd633" />
      </Art>
      {/* Gift box. */}
      <Art box="0 0 60 30" className="right-1 bottom-1 h-[30px] w-[60px]">
        <rect x="2" y="8" width="26" height="22" rx="2" fill="#e0312e" /><path d="M15 8v22M2 15h26" stroke="#ffcf4d" strokeWidth="4" />
        <rect x="34" y="14" width="22" height="16" rx="2" fill="#479fd8" /><path d="M45 14v16M34 20h22" stroke="#fff" strokeWidth="3" />
      </Art>
      <Falling count={18} color="#fff" />
    </>
  ),
  front: (
    <>
      <path d="M52 62C56 8 126-10 160 18C180 34 190 54 188 74L170 72C168 52 160 44 150 40L168 62z" fill="#e0312e" stroke="#a51d24" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M52 66Q110 28 168 66" fill="none" stroke="#fff" strokeWidth="17" strokeLinecap="round" />
      <circle cx="180" cy="78" r="12" fill="#fff" stroke="#d8e3ee" strokeWidth="2" />
      <path d="M52 138q58 30 116 0" fill="none" stroke="#e0312e" strokeWidth="13" strokeLinecap="round" />
      <path d="M96 154h28l-4-6q-2-12-10-12t-10 12z" fill="#ffd633" stroke="#b8860b" strokeWidth="2.5" strokeLinejoin="round" transform="translate(0 12)" />
      <circle cx="110" cy="170" r="4" fill="#b8860b" />
    </>
  )
}

/* ---------- Snow ---------- */

const snow: Scene = {
  label: 'Tuyết',
  title: 'Trời lạnh rồi nè!',
  sky: 'from-[#a9cdea] to-[#e9f5ff]',
  backdrop: (
    <>
      <Hills far="#dbeefc" near="#fff" />
      <Tree pine leaves="#5b9c8a" className="right-[24%] bottom-4 h-[46px] w-[33px]" />
      <Tree pine leaves="#3f8574" className="right-[17%] bottom-3 h-[62px] w-[44px]" />
      {/* Snowman. */}
      <Art box="0 0 70 100" className="right-4 bottom-2 h-[100px] w-[70px]">
        <path d="M14 58L0 44M56 58l14-14" stroke="#8a5a3b" strokeWidth="3" strokeLinecap="round" />
        <g fill="#fff" stroke="#bcd8ee" strokeWidth="2"><circle cx="35" cy="72" r="26" /><circle cx="35" cy="34" r="18" /></g>
        <path d="M20 18h30M26 17V4h18v13" fill="#33425c" stroke="#33425c" strokeWidth="4" strokeLinejoin="round" />
        <g fill="#222a39"><circle cx="29" cy="30" r="2.5" /><circle cx="42" cy="30" r="2.5" /><circle cx="35" cy="66" r="2.8" /><circle cx="35" cy="77" r="2.8" /></g>
        <path d="M35 36l16 3-16 4z" fill="#ff9229" />
        <path d="M19 48q16 8 32 0M26 51l-3 16" fill="none" stroke="#e0312e" strokeWidth="7" strokeLinecap="round" />
      </Art>
      <Falling count={28} color="#fff" />
    </>
  ),
  front: (
    <>
      {/* Woolly hat with a pompom. */}
      <path d="M50 66C48-2 172-2 170 66z" fill="#e5574f" />
      <path d="M82 24q-10 16-10 34M110 16v36M138 24q10 16 10 34" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
      <path d="M50 66Q110 42 170 66" fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
      <circle cx="110" cy="10" r="14" fill="#fff" stroke="#d8e3ee" strokeWidth="2" />
      {/* Woolly scarf. */}
      <path d="M48 136q62 32 124 0" fill="none" stroke="#3fa66b" strokeWidth="21" strokeLinecap="round" />
      <path d="M140 150l8 36" stroke="#3fa66b" strokeWidth="21" />
      <path d="M72 146l-4 15M98 153l-1 16M126 152l3 16M134 170l21-5" stroke="#cdeeda" strokeWidth="5" />
      <path d="M141 189l-1 8M148 187v9M155 186l2 8" stroke="#3fa66b" strokeWidth="4" strokeLinecap="round" />
    </>
  )
}

const none: Scene = {
  label: 'Mặc định',
  title: 'Chào bạn!',
  sky: 'from-[#bfe4fb] to-[#eef9ff]',
  backdrop: (
    <>
      <Sun />
      <Clouds />
      <Hills far="#bfe8a8" near="#9bd987" />
      <Tree className="right-[18%] bottom-3 h-[44px]" />
      <Tree pine className="right-[11%] bottom-4 h-[54px]" />
      <Tree className="right-3 bottom-2 h-[62px]" />
    </>
  )
}

export const SCENES: Record<Effect, Scene> = { none, 'lunar-new-year': lunarNewYear, 'mid-autumn': midAutumn, halloween, noel, snow }
