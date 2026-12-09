import { useEffect, useRef, useState, type ReactNode } from 'react'
import { rarityOf } from '../../shared/catalog'
import { perksOf, SKILLS } from '../../shared/level'
import { freeSpinIn, SLICES, SPIN_COST, weightOf, type Slice } from '../../shared/wheel'
import { FertilizerIcon } from '../art/Tools'
import { duration } from '../format'
import { useGarden, useNow } from '../store'
import { Coin, Popup } from './bits'
import { Hint } from './Hint'

const ARC = 360 / SLICES.length
const SPIN_MS = 3400

const treasure = (slice: Slice) => [slice.seed, slice.pot].find((kind) => kind === 'legend' || kind === 'mythic')

const fillOf = (slice: Slice) => {
  if (treasure(slice) === 'mythic') return '#ff9f9f'
  if (treasure(slice) === 'legend') return '#ffd04a'
  if (slice.seed) return '#c9efc4'
  if (slice.pot) return '#d6e4ff'
  if (slice.gems) return '#bfeeee'
  return slice.fertilizer ? '#f2ddc9' : slice.gold! > 100 ? '#ffe9a8' : '#fff4d6'
}

const nameOf = (slice: Slice) => {
  const kind = slice.seed ?? slice.pot
  if (kind) return `${slice.seed ? 'Hạt' : 'Chậu'} ${kind === 'any' ? 'thường' : rarityOf(kind).name}`
  return slice.gold ? `${slice.gold} vàng` : slice.gems ? `${slice.gems} kim cương` : 'Phân bón'
}

const point = (angle: number, radius: number) => {
  const rad = ((angle - 90) * Math.PI) / 180
  return `${100 + radius * Math.cos(rad)} ${100 + radius * Math.sin(rad)}`
}

const coin = (x: number, y: number) => (
  <g key={`${x}-${y}`}><circle cx={x} cy={y} r="9" fill="#ffc93c" stroke="#d98e00" strokeWidth="2" /><circle cx={x} cy={y} r="4" fill="none" stroke="#fff3b8" strokeWidth="1.8" /></g>
)

const potIcon = (color: string) => (
  <g stroke="#fff" strokeWidth="1.2"><path d="M91 22h18l-3 15h-12Z" fill={color} /><rect x="89" y="18" width="22" height="6" rx="2" fill={color} /></g>
)

/** The picture in one cell, drawn at the top of the wheel then rotated into the right place. */
function Prize({ slice }: { slice: Slice }): ReactNode {
  const label = (text: string) => <text x="100" y="49" fontSize="8.5">{text}</text>
  // With lots of money, draw a whole stack of coins.
  if (slice.gold) return <>{slice.gold > 100 ? [coin(93, 30), coin(107, 30), coin(100, 22)] : coin(100, 27)}{label(`${slice.gold}`)}</>
  if (slice.gems) return <><text x="100" y="35" fontSize="19">💎</text>{label(`${slice.gems}`)}</>
  if (slice.fertilizer) return <><svg x="89" y="15" width="22" height="22" viewBox="0 0 80 80"><FertilizerIcon /></svg>{label('Phân')}</>
  const rare = treasure(slice)
  const text = rare ? rarityOf(rare).name : slice.seed ? 'Hạt' : 'Chậu'
  if (slice.seed) return <><text x="100" y="35" fontSize="20">🌱</text>{label(text)}</>
  return <>{potIcon(rare === 'mythic' ? '#d93a2b' : rare === 'legend' ? '#8a63d2' : '#f2a477')}{label(text)}</>
}

/** Chance of winning each prize, with the luck skill already counted. */
function WheelOdds({ luck }: { luck: number }) {
  return (
    <>
      <ul className="space-y-1">
        {[...SLICES].sort((a, b) => weightOf(b, luck) - weightOf(a, luck)).map((slice) => (
          <li key={nameOf(slice)} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border border-black/10" style={{ background: fillOf(slice) }} />
            <span className="flex-1">{nameOf(slice)}</span>
            <b>{(weightOf(slice, luck) / 100).toLocaleString('vi-VN')}%</b>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[10px] text-neutral-400">Cây và chậu Legend, Mythic chỉ có ở đây. 🍀 May mắn bậc {luck}/{SKILLS.luck.max}.</p>
    </>
  )
}

export function Wheel() {
  const { garden, act, show } = useGarden()
  const now = useNow()
  const [turn, setTurn] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Closing the window mid-spin: the prize is already in storage, show it right away.
  const pending = useRef<ReturnType<typeof useGarden.getState>['loot']>(null)
  useEffect(() => () => {
    clearTimeout(timer.current)
    if (pending.current) useGarden.getState().show(pending.current)
  }, [])
  const wait = freeSpinIn(garden.spun, now)

  const spin = async () => {
    setSpinning(true)
    const after = await act({ type: 'spin' }, true)
    const loot = after?.loot
    if (!loot || loot.slice === null) return setSpinning(false)
    pending.current = loot
    // Spins five turns then stops so the winning cell lands right under the pointer.
    const target = (360 - (loot.slice * ARC + ARC / 2) + 360) % 360
    setTurn((current) => current + 1800 + ((target - (current % 360) + 360) % 360))
    timer.current = setTimeout(() => {
      pending.current = null
      setSpinning(false)
      show(loot)
    }, SPIN_MS)
  }

  return (
    <Popup title="Vòng quay may mắn">
      <div className="relative mx-auto mt-2 w-[min(250px,100%)]">
        <span aria-hidden className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 text-[26px] leading-none drop-shadow">🔻</span>
        {/* Clip to a circle: while rotating, the frame's corners do not stick out and show a scrollbar. */}
        <div className="overflow-hidden rounded-full shadow-md">
          <svg viewBox="0 0 200 200" className="garden-wheel block w-full" style={{ rotate: `${turn}deg` }} role="img" aria-label="Vòng quay">
            <circle cx="100" cy="100" r="100" fill="#fff" />
            {SLICES.map((slice, i) => (
              <g key={i}>
                <path d={`M100 100L${point(i * ARC, 93)}A93 93 0 0 1 ${point((i + 1) * ARC, 93)}Z`} fill={fillOf(slice)} stroke="#fff" strokeWidth="2" />
                <g transform={`rotate(${i * ARC + ARC / 2} 100 100)`} textAnchor="middle" fontWeight="800" fill="#4a2f27">
                  <Prize slice={slice} />
                </g>
              </g>
            ))}
            <circle cx="100" cy="100" r="17" fill="#fff" />
            <circle cx="100" cy="100" r="11" fill="#ff7d9c" />
          </svg>
        </div>
      </div>
      <div className="mt-4 flex flex-col items-center gap-2">
        <button type="button" className="garden-button w-44 bg-linear-to-b from-orange-400 to-rose-500 py-2 text-[14px]"
          disabled={spinning || (wait > 0 && garden.gold < SPIN_COST)} onClick={() => void spin()}>
          {spinning ? 'Đang quay…' : wait ? <>Quay · <Coin />{SPIN_COST}</> : 'Quay miễn phí!'}
        </button>
        <p className="h-4 text-[11px] text-neutral-500 tabular-nums">{wait ? `Lượt miễn phí sau ${duration(wait)}` : 'Cứ 4 giờ được một lượt miễn phí'}</p>
        <Hint label="Tỉ lệ vòng quay"><WheelOdds luck={perksOf(garden.xp).luck} /></Hint>
      </div>
    </Popup>
  )
}
