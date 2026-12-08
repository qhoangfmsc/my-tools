import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cycleOf } from '../shared/attendance'
import { speciesById } from '../shared/catalog'
import { dateKey } from '../../../core/shared/date'
import { levelOf } from '../shared/level'
import { hasGift, isRipe, progress, remaining, STAGE_NAMES, stageOf, waterCut, waterIn, type Plant } from '../shared/game'
import { periodOf, placeOf, SKY_NAMES } from '../shared/weather'
import { freeSpinIn } from '../shared/wheel'
import { cheer, CHEER_MS, type Care as CareKind } from './art/cheer'
import type { Painter, View } from '../../../core/renderer/motion/canvas'
import { setFrameRate } from '../../../core/renderer/motion/clock'
import { MotionCanvas } from '../../../core/renderer/motion/MotionCanvas'
import { Pot } from './art/Pot'
import { Room } from './art/Room'
import { Thermometer } from './art/Thermometer'
import { CanIcon, FertilizerIcon } from './art/Tools'
import { duration, skyEmoji } from './format'
import { Music } from './Music'
import { Album } from './popups/Album'
import { Bag } from './popups/Bag'
import { Coin, RarityTag } from './popups/bits'
import { CheckIn } from './popups/CheckIn'
import { Goals } from './popups/Goals'
import { Reward } from './popups/Reward'
import { Settings } from './popups/Settings'
import { Shop } from './popups/Shop'
import { Skills } from './popups/Skills'
import { Weather } from './popups/Weather'
import { Wheel } from './popups/Wheel'
import { useGarden, useNow, type PopupName } from './store'

const POPUPS = { checkin: CheckIn, wheel: Wheel, shop: Shop, album: Album, bag: Bag, weather: Weather, settings: Settings, skills: Skills, goals: Goals }
const POUR_MS = 1600
const FRAME: View = [0, 0, 200, 230]
/** Độ cao tán cây theo giai đoạn, để chớp lấp lánh nổ đúng chỗ. */
const CROWN_Y = [140, 130, 116, 96, 88]

/** Cây vươn vai: nhún xuống lấy đà, vươn cao rồi về dáng cũ. Bón phân thì vươn mạnh hơn. */
function stretch(frame: Element | null, care: CareKind) {
  const reach = care === 'feed' ? 1.2 : 1.13
  frame?.querySelector('.pot-grow')?.animate(
    [{ scale: '1 1' }, { scale: '1.07 0.9', offset: 0.2 }, { scale: `0.94 ${reach}`, offset: 0.48 }, { scale: '1.04 0.96', offset: 0.7 }, { scale: '0.99 1.02', offset: 0.86 }, { scale: '1 1' }],
    { duration: 1000, easing: 'ease-in-out' }
  )
}

/** Icon trơn, không khung. Chỉ chấm đỏ khi có việc đang chờ. */
function IconButton({ popup, emoji, label, alert }: { popup: PopupName; emoji: string; label: string; alert?: boolean }) {
  const open = useGarden((s) => s.open)
  return (
    <button type="button" aria-label={alert ? `${label} (có quà)` : label} className="garden-icon group" onClick={() => open(popup)}>
      <span aria-hidden className="drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)] transition group-hover:scale-115">{emoji}</span>
      <span aria-hidden className="pointer-events-none absolute top-1/2 right-full mr-1 -translate-y-1/2 rounded-md bg-black/70 px-2 py-1 text-[11px] font-bold whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{label}</span>
      {alert && <span aria-hidden className="absolute top-0.5 right-0.5 size-2.5 rounded-full border border-white bg-red-500" />}
    </button>
  )
}

/** Góc trên: giờ, nhiệt kế, ví bên trái; các icon nhỏ bên phải. */
function Corners({ now }: { now: number }) {
  const { garden, forecast, open } = useGarden()
  const date = new Date(now)
  const place = placeOf(garden.city, garden.spot).name
  const cycle = cycleOf(garden.attendance, dateKey(date))
  const { level, into, need } = levelOf(garden.xp)
  return (
    <>
      <div className="garden-ink absolute top-2 left-2.5 flex flex-col items-start gap-1 text-[12px]">
        <time title={date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' })} className="text-[15px] tabular-nums">
          {date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
        </time>
        <button type="button" onClick={() => open('weather')} title={`${place} · xem dự báo`} className="flex cursor-pointer items-center gap-1">
          <Thermometer temp={forecast?.now.temp} className="h-6" />
          <span>{forecast ? `${Math.round(forecast.now.temp)}°` : '--°'}</span>
          <span role="img" aria-label={forecast ? SKY_NAMES[forecast.now.sky] : 'Chưa có dự báo'}>{forecast ? skyEmoji(forecast.now.sky, periodOf(date.getHours()) === 'night') : ''}</span>
        </button>
        <button type="button" aria-label="Ví của bạn, mở tiệm" onClick={() => open('shop')} className="flex cursor-pointer gap-2">
          <span><Coin /> {garden.gold}</span>
          <span>💎 {garden.gems}</span>
        </button>
        <button type="button" aria-label={`Cấp ${level}, mở bảng kỹ năng`} title="Kinh nghiệm & kỹ năng" onClick={() => open('skills')} className="flex cursor-pointer items-center gap-1.5">
          <span>⭐ Cấp {level}</span>
          <span className="h-1.5 w-14 overflow-hidden rounded-full bg-black/25"><span className="block h-full rounded-full bg-amber-300" style={{ width: `${(into / need) * 100}%` }} /></span>
        </button>
      </div>
      <nav aria-label="Trong vườn" className="absolute top-1.5 right-1.5 flex flex-col gap-0.5">
        <IconButton popup="checkin" emoji="🎁" label="Điểm danh" alert={!cycle.checked} />
        <IconButton popup="wheel" emoji="🎡" label="Vòng quay may mắn" alert={!freeSpinIn(garden.spun, now)} />
        <IconButton popup="goals" emoji="🏆" label="Thành tựu" alert={hasGift(garden)} />
        <IconButton popup="shop" emoji="🛍️" label="Tiệm vườn" />
        <IconButton popup="album" emoji="📖" label="Sổ sưu tầm" />
        <IconButton popup="bag" emoji="🌰" label="Túi hạt" />
        <IconButton popup="settings" emoji="⚙️" label="Cài đặt vườn" />
      </nav>
    </>
  )
}

function WateringCan() {
  return (
    <div aria-hidden className="pointer-events-none absolute top-[34%] left-[60%] w-[38%]">
      <CanIcon className="garden-can w-full" />
      {/* Giọt nước rơi ra từ đúng đầu vòi. */}
      <svg className="absolute top-[60%] -left-[12%] w-1/2 overflow-visible" viewBox="0 0 40 60" fill="#7cc8ff">
        {[[8, 4], [11, 2], [6, 8], [10, 6]].map(([x, y], i) => (
          <circle key={i} className="garden-drop" cx={x} cy={y} r="2.5" style={{ animationDelay: `${0.45 + i * 0.12}s` }} />
        ))}
      </svg>
    </div>
  )
}

/** Một việc chăm cây: icon trơn, dưới là chú thích ngắn. */
function Care({ label, caption, disabled, title, onClick, children }: { label: string; caption: string; disabled?: boolean; title?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={title ?? label} disabled={disabled} onClick={onClick}
      className="group flex min-w-14 cursor-pointer flex-col items-center disabled:cursor-default">
      <span className="grid h-8 place-items-center drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)] transition group-hover:scale-115 group-disabled:scale-100 group-disabled:opacity-45">{children}</span>
      <span className="garden-ink text-[11px] tabular-nums">{caption}</span>
    </button>
  )
}

function Controls({ plant, now, onWater, onBoost }: { plant: Plant; now: number; onWater: () => void; onBoost: () => void }) {
  const { garden, act } = useGarden()
  const species = speciesById.get(plant.species)!
  const ripe = isRipe(plant, now)
  const wait = waterIn(plant, now, waterCut(garden))
  return (
    <>
      <p className="garden-ink flex items-center gap-1.5 text-[12px]">
        <span>{species.name}</span>
        <RarityTag rarity={species.rarity} />
        <span className="tabular-nums">{ripe ? 'lớn rồi!' : `còn ${duration(remaining(plant, now))}`}</span>
      </p>
      <div role="progressbar" aria-label="Độ lớn của cây" title={STAGE_NAMES[stageOf(plant, now)]} aria-valuenow={Math.round(progress(plant, now) * 100)} aria-valuemin={0} aria-valuemax={100}
        className="h-1.5 w-36 overflow-hidden rounded-full bg-black/25">
        <div className="h-full rounded-full bg-lime-300 transition-[width] duration-700" style={{ width: `${progress(plant, now) * 100}%` }} />
      </div>
      <div className="flex justify-center gap-5">
        {ripe ? (
          <Care label="Thu hoạch" caption="Thu hoạch" onClick={() => void act({ type: 'harvest' })}><span className="text-[26px]">🧺</span></Care>
        ) : (
          <>
            <Care label="Tưới" caption={wait ? duration(wait) : 'Tưới'} disabled={wait > 0} onClick={onWater}><CanIcon className="h-7" /></Care>
            <Care label="Bón phân" caption={`Bón · ${garden.fertilizer}`} disabled={!garden.fertilizer}
              title={garden.fertilizer ? 'Bớt một nửa thời gian còn lại' : 'Hết phân: mua ở tiệm hoặc săn quà'} onClick={onBoost}>
              <FertilizerIcon className="h-7" />
            </Care>
          </>
        )}
      </div>
    </>
  )
}

export function Game() {
  const { garden, forecast, popup, loot, act, loadWeather } = useGarden()
  const fps = useGarden((s) => s.options.fps)
  // Độ mượt đã chọn chỉ áp dụng khi đang ở vườn.
  useEffect(() => {
    setFrameRate(fps)
    return () => setFrameRate(null)
  }, [fps])
  const now = useNow()
  const [pouring, setPouring] = useState(false)
  const [burst, setBurst] = useState<Painter[] | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const forget = () => timers.current.splice(0).forEach(clearTimeout)
  useEffect(() => forget, [])
  // Dự báo tự làm mới; phần nền đã nhớ tạm nên không gọi mạng dồn dập.
  useEffect(() => {
    const timer = setInterval(() => void loadWeather(), 60_000)
    return () => clearInterval(timer)
  }, [loadWeather])

  const { plant } = garden
  const species = plant ? speciesById.get(plant.species) : undefined
  const later = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms))
  const shake = () => frame.current?.querySelector('button')?.animate(
    [{ translate: '0 0', scale: '1 1' }, { translate: '0 -14px', scale: '1.04 0.98', offset: 0.35 }, { translate: '0 0', scale: '1.03 0.96', offset: 0.7 }, { translate: '0 0', scale: '1 1' }],
    { duration: 500, easing: 'ease-out' }
  )
  /** Phản hồi của cây sau khi được chăm. */
  const delight = (care: CareKind, stage: number) => {
    stretch(frame.current, care)
    setBurst([cheer(care, performance.now() / 1000, CROWN_Y[stage]!)])
    later(CHEER_MS, () => setBurst(null))
  }
  const water = async () => {
    if (!(await act({ type: 'water' })) || !plant) return
    forget()
    setBurst(null)
    setPouring(true)
    // Nước rơi tới đất rồi cây mới vươn vai.
    later(850, () => delight('water', stageOf(plant, Date.now())))
    later(POUR_MS, () => setPouring(false))
  }
  const boost = async () => {
    if (!(await act({ type: 'fertilize' })) || !plant) return
    forget()
    setPouring(false)
    delight('feed', stageOf(plant, Date.now()))
  }
  const Open = popup && POPUPS[popup]
  // Có cửa sổ che lên thì cảnh phía sau đứng yên. Trừ Cài đặt: ở đó đang đo máy và thử độ mượt.
  const covered = Boolean((popup && popup !== 'settings') || loot) || undefined

  return (
    <div className="card relative min-h-0 flex-1 overflow-hidden">
      <div data-still={covered} className="garden-scene contents">
        <Room period={periodOf(new Date(now).getHours())} sky={forecast?.now.sky ?? 'clear'} decor={garden.decor} />
        <div className="absolute inset-0 flex flex-col items-center justify-end gap-1 px-2 pb-2">
          <div className="flex min-h-0 w-full flex-1 items-end justify-center">
            {/* Khung giữ đúng tỉ lệ chậu để bình tưới luôn rót trúng. */}
            <div ref={frame} className="relative aspect-[200/230] h-[min(100%,310px)] max-w-full">
              <button type="button" aria-label="Lay chậu cây" className="block size-full cursor-pointer" onClick={shake}>
                <Pot species={species} stage={plant ? stageOf(plant, now) : 0} skin={garden.decor.pot} className="size-full" />
              </button>
              {burst && <MotionCanvas painters={burst} view={FRAME} className="pot-fx" />}
              {pouring && <WateringCan />}
            </div>
          </div>
          {plant ? <Controls plant={plant} now={now} onWater={() => void water()} onBoost={() => void boost()} /> : (
            <>
              <p className="garden-ink text-center text-[12px]">
                {garden.bag.length ? `Chậu trống · còn ${garden.bag.length} hạt` : 'Chậu trống và túi hết hạt'}
              </p>
              <Care label="Gieo hạt" caption={garden.bag.length ? 'Gieo hạt' : 'Nhặt hạt rồi gieo'} onClick={() => void act({ type: 'sow' })}><span className="text-[26px]">🌱</span></Care>
            </>
          )}
        </div>
      </div>
      <Corners now={now} />
      <Music />
      {Open && <Open />}
      {loot && <Reward loot={loot} />}
    </div>
  )
}
