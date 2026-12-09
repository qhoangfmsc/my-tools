import { useState } from 'react'
import { cycleOf, MAKEUP_COST, MONTH_DAYS, MONTH_REWARDS, WEEK_DAYS, WEEK_REWARDS } from '../../shared/attendance'
import { dateKey } from '../../../../core/shared/date'
import { Pet } from '../art/Pet'
import { useGarden, useNow } from '../store'
import { Coin, Popup } from './bits'
import { mergedParts, rewardParts } from './rewards'

const LINES = [
  'Chủ ơi, quà nguội hết rồi kìa!',
  'Em canh hộp quà cả đêm đó, khen em đi.',
  'Không lụm là em lụm giùm à nha.',
  'Quà hôm nay thơm lắm, em ngửi thử rồi.',
  'Lụm quà đi rồi mình chơi bóng!',
  'Em hứa không gặm hộp quà… gặm xíu thôi.'
]
const PASTEL = ['bg-rose-100', 'bg-orange-100', 'bg-amber-100', 'bg-lime-100', 'bg-sky-100', 'bg-violet-100']

const Done = () => <span aria-hidden className="absolute -top-1 -right-1 grid size-[18px] place-items-center rounded-full bg-emerald-500 text-[11px] font-black text-white">✓</span>

function Day({ index, filled, claimable }: { index: number; filled: number; claimable: boolean }) {
  const done = index < filled
  const last = index === WEEK_DAYS - 1
  return (
    <li aria-label={`Ngày ${index + 1}${done ? ', đã nhận' : ''}`}
      className={`relative flex h-[74px] flex-col items-center justify-center gap-1 rounded-2xl ${last ? 'col-span-2 bg-linear-to-br from-amber-200 to-pink-200' : PASTEL[index]} ${
        claimable && index === filled ? 'ring-2 ring-rose-400 ring-offset-2 ring-offset-[#fffaf0]' : ''}`}>
      <span className="text-[10px] font-bold text-black/40">{last ? '🎁 Ngày 7' : `Ngày ${index + 1}`}</span>
      <span className={`flex items-start justify-center gap-2 ${done ? 'opacity-30' : ''}`}>
        {rewardParts(WEEK_REWARDS[index]!).map((part, i) => (
          <span key={i} className="flex flex-col items-center gap-0.5">
            <span className="text-[19px] leading-none">{part.icon}</span>
            <span className="text-[11px] leading-none font-bold">{part.text}</span>
          </span>
        ))}
      </span>
      {done && <Done />}
    </li>
  )
}

/** One 7-cell stretch of the month board, the goal being the big gift. */
function Milestone({ index, month }: { index: number; month: number }) {
  const day = (index + 1) * WEEK_DAYS
  const filled = Math.max(0, Math.min(WEEK_DAYS, month - index * WEEK_DAYS))
  const done = filled === WEEK_DAYS
  return (
    <li aria-label={`Mốc ${day} ngày${done ? ', đã nhận' : ''}`} className="relative flex flex-col items-center gap-1 rounded-2xl bg-white px-1 py-2 shadow-sm">
      <span className="text-[20px] leading-none">{done ? '🎉' : '🎁'}</span>
      <span className="text-[10px] font-bold text-black/40">Mốc {day}</span>
      <span className={`flex flex-col items-center gap-0.5 text-[11px] leading-tight font-bold ${done ? 'opacity-30' : ''}`}>
        {rewardParts(MONTH_REWARDS[day - 1]!).map((part, i) => <span key={i}>{part.icon} {part.text}</span>)}
      </span>
      <span className="mt-auto h-1 w-3/4 overflow-hidden rounded-full bg-rose-100">
        <span className="block h-full rounded-full bg-rose-400" style={{ width: `${(filled / WEEK_DAYS) * 100}%` }} />
      </span>
      {done && <Done />}
    </li>
  )
}

export function CheckIn() {
  const { garden, act } = useGarden()
  const cycle = cycleOf(garden.attendance, dateKey(new Date(useNow())))
  const [line] = useState(() => LINES[Math.floor(Math.random() * LINES.length)]!)
  // One check-in receives both the week cell and the month cell: merged to stay compact.
  const rewards = [
    ...(cycle.weekCount < WEEK_DAYS ? [WEEK_REWARDS[cycle.weekCount]!] : []),
    ...(cycle.month < MONTH_DAYS ? [MONTH_REWARDS[cycle.month]!] : [])
  ]
  const today = mergedParts(rewards)
  return (
    <Popup title="Điểm danh">
      <div className="space-y-4 px-1 pb-1">
        <div className="flex items-end gap-2">
          <Pet id={garden.decor.pet} mood={cycle.checked ? 'sit' : 'play'} className="h-14 w-[68px] shrink-0" />
          <p className="mb-2 rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-[12px] font-semibold shadow-sm">
            {cycle.checked ? 'Hôm nay lụm rồi nha, mai quay lại với em!' : line}
          </p>
        </div>

        <section>
          <p className="mb-2 flex justify-between text-[12px] font-bold"><span>Tuần này</span><span className="text-black/40">{cycle.weekCount}/{WEEK_DAYS}</span></p>
          <ul className="grid grid-cols-4 gap-2">
            {WEEK_REWARDS.map((_, i) => <Day key={i} index={i} filled={cycle.weekCount} claimable={!cycle.checked} />)}
          </ul>
        </section>

        <section>
          <p className="mb-2 flex justify-between text-[12px] font-bold"><span>Quà tháng</span><span className="text-black/40">{cycle.month}/{MONTH_DAYS} ngày</span></p>
          <ul className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => <Milestone key={i} index={i} month={cycle.month} />)}
          </ul>
        </section>

        <div className="flex flex-col items-center gap-2">
          <p className="flex h-4 items-center gap-2 text-[11px] text-neutral-500">
            {!cycle.checked && <><span>Hôm nay nhận:</span>{today.map((part, i) => <b key={i}>{part.icon} {part.text}</b>)}</>}
          </p>
          <button type="button" className="garden-button w-full bg-linear-to-b from-pink-400 to-rose-500 py-2.5 text-[14px]"
            disabled={cycle.checked} onClick={() => void act({ type: 'checkin' })}>
            {cycle.checked ? 'Đã nhận hôm nay ✓' : 'Nhận quà 🎉'}
          </button>
          {/* Keeps its place even when there is nothing to offset, so the content stays still. */}
          <button type="button" className={`cursor-pointer text-[11px] font-bold text-violet-600 underline disabled:cursor-default disabled:text-neutral-400 ${cycle.missed ? '' : 'invisible'}`}
            disabled={!cycle.checked || garden.gold < MAKEUP_COST}
            title={!cycle.checked ? 'Nhận quà hôm nay trước đã' : garden.gold < MAKEUP_COST ? 'Chưa đủ vàng' : 'Lấp thêm một ô'}
            onClick={() => void act({ type: 'makeup' })}>
            Điểm danh bù {cycle.missed} ngày lỡ · <Coin />{MAKEUP_COST}/ngày
          </button>
        </div>
      </div>
    </Popup>
  )
}
