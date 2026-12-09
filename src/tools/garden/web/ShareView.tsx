/** The Garden for guests: the same frame as the real game (the room, the pot, the watering can) rather than loose blocks. */
import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import appIcon from '../../../core/renderer/assets/app-icon.png'
import { setFrameRate } from '../../../core/renderer/motion/clock'
import { MotionCanvas } from '../../../core/renderer/motion/MotionCanvas'
import type { Painter } from '../../../core/renderer/motion/canvas'
import type { ShareViewProps } from '../../../core/renderer/web/shareTypes'
import { CROWN_Y, FRAME, POUR_MS, stretch, WateringCan } from '../renderer/art/care'
import { cheer, CHEER_MS } from '../renderer/art/cheer'
import { Pot } from '../renderer/art/Pot'
import { Room } from '../renderer/art/Room'
import { CanIcon } from '../renderer/art/Tools'
import { duration } from '../renderer/format'
import { rarityOf, speciesById } from '../shared/catalog'
import { STAGE_NAMES } from '../shared/game'
import type { GardenShareAction, GardenShareView } from '../shared/help'
import { periodOf } from '../shared/weather'

/** Countdown on the client from the number the server reported, to avoid asking the server every second. */
function useCountdown(ms: number): number {
  const [left, setLeft] = useState(ms)
  const from = useRef({ ms, at: Date.now() })
  useEffect(() => {
    from.current = { ms, at: Date.now() }
    setLeft(ms)
    if (ms <= 0) return
    const timer = setInterval(() => setLeft(Math.max(0, from.current.ms - (Date.now() - from.current.at))), 500)
    return () => clearInterval(timer)
  }, [ms])
  return left
}

export function GardenShare({ view, busy, message, act }: ShareViewProps) {
  const data = view as GardenShareView
  const wait = useCountdown(data.waitMs)
  const remaining = useCountdown(data.plant?.remainingMs ?? 0)
  const [pouring, setPouring] = useState(false)
  const [burst, setBurst] = useState<Painter[] | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  // On the web it runs 30 frames/second for smoothness, and on leaving the page hands back the default beat.
  useEffect(() => {
    setFrameRate(30)
    return () => setFrameRate(null)
  }, [])
  const species = data.plant ? speciesById.get(data.plant.species) : undefined
  const later = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms))

  const water = async () => {
    const action: GardenShareAction = { type: 'water' }
    if (!(await act(action)) || !data.plant) return
    setBurst(null)
    setPouring(true)
    // Water falls to the soil and only then does the plant stretch, just like in the app.
    later(850, () => {
      stretch(frame.current, 'water')
      setBurst([cheer('water', performance.now() / 1000, CROWN_Y[data.plant!.stage]!)])
      later(CHEER_MS, () => setBurst(null))
    })
    later(POUR_MS, () => setPouring(false))
  }

  const ripe = data.plant?.ripe ?? false
  const rarity = species ? rarityOf(species.rarity) : null
  return (
    <div className="flex h-dvh justify-center md:p-6 lg:p-10">
      <div className="relative h-full w-full max-w-[460px] overflow-hidden bg-[#fffaf0] md:rounded-[28px] md:shadow-[0_20px_60px_rgb(71_159_216/0.25)]">
        <div className="garden-scene contents">
          <Room period={periodOf(new Date().getHours())} sky="clear" decor={data.decor} />
          <div className="absolute inset-0 flex flex-col items-center justify-end gap-1.5 px-2 pt-16 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex min-h-0 w-full flex-1 items-end justify-center">
              <div ref={frame} className="relative aspect-[200/230] h-[min(100%,340px)] max-w-full">
                <Pot species={species} stage={data.plant?.stage ?? 0} skin={data.pot} className="size-full" />
                {burst && <MotionCanvas painters={burst} view={FRAME} className="pot-fx" />}
                {pouring && <WateringCan />}
              </div>
            </div>
            {data.plant && species && rarity ? (
              <>
                <p className="garden-ink flex items-center gap-1.5 text-[13px]">
                  <span>{species.name}</span>
                  <span className={`rounded-full px-2 py-px text-[10px] font-bold ${species.rarity === 'common' ? 'border border-slate-300 text-slate-500' : 'text-white'}`} style={{ background: rarity.color }}>{rarity.name}</span>
                  <span className="tabular-nums">{ripe ? 'lớn rồi!' : `còn ${duration(remaining)}`}</span>
                </p>
                <div role="progressbar" aria-label="Độ lớn của cây" title={STAGE_NAMES[data.plant.stage]} aria-valuenow={Math.round(data.plant.progress * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2 w-44 overflow-hidden rounded-full bg-black/25">
                  <div className="h-full rounded-full bg-lime-300 transition-[width] duration-700" style={{ width: `${data.plant.progress * 100}%` }} />
                </div>
                {ripe ? (
                  <p className="garden-ink text-[13px]">Chờ chủ vườn thu hoạch nhé!</p>
                ) : (
                  <button type="button" aria-label="Tưới giúp" disabled={busy || wait > 0} onClick={() => void water()} className="group flex min-w-24 cursor-pointer flex-col items-center py-1 disabled:cursor-default">
                    <span className="grid h-11 place-items-center drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)] transition active:scale-90 group-disabled:opacity-45"><CanIcon className="h-10" /></span>
                    <span className="garden-ink text-[13px] tabular-nums">{wait > 0 ? duration(wait) : 'Tưới giúp'}</span>
                  </button>
                )}
              </>
            ) : (
              <p className="garden-ink text-center text-[13px]">Chậu đang trống, quay lại sau nhé!</p>
            )}
          </div>
        </div>
        <a href="/" aria-label="Về phòng chat" className="absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-white/80 py-1 pr-3 pl-1.5 text-[13px] font-semibold text-ink shadow-sm backdrop-blur active:scale-95">
          <ArrowLeft size={16} /><img src={appIcon} alt="" width={22} height={22} />Our Globe
        </a>
        {message && <p className="absolute inset-x-3 top-14 z-10 rounded-2xl bg-amber-50 px-3 py-2.5 text-center text-[13px] text-amber-800 shadow" role="alert">{message}</p>}
      </div>
    </div>
  )
}
