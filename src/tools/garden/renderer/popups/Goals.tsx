import { PRIZES, QUESTS, type Difficulty } from '../../shared/achievements'
import { rarityOf, type Rarity } from '../../shared/catalog'
import { tallyOf } from '../../shared/game'
import { useGarden } from '../store'
import { Coin, Popup } from './bits'
import { Hint } from './Hint'

function PrizeOdds() {
  return (
    <Hint label="Tỉ lệ quà">
      {(Object.keys(PRIZES) as Difficulty[]).map((id) => {
        const prize = PRIZES[id]
        return (
          <p key={id} className="flex justify-between gap-2 py-0.5">
            <b style={{ color: prize.color }}>{prize.name}</b>
            <span>{(Object.entries(prize.odds) as [Rarity, number][]).map(([rarity, share]) => `${rarityOf(rarity).name} ${share}%`).join(' · ')}</span>
          </p>
        )
      })}
      <p className="mt-1 text-neutral-400">Món nhận được là hạt hoặc chậu, nửa nửa.</p>
    </Hint>
  )
}

/** Repeating achievements: when the bar fills, take the gift then count a new round. */
export function Goals() {
  const { garden, act } = useGarden()
  return (
    <Popup title="Thành tựu">
      <div className="mb-1.5 flex justify-end"><PrizeOdds /></div>
      <ul className="space-y-2">
        {QUESTS.map((quest) => {
          const { have, done } = tallyOf(garden, quest.id)
          const prize = PRIZES[quest.difficulty]
          const ready = have >= quest.goal
          const waiting = Math.floor(have / quest.goal)
          return (
            <li key={quest.id} className={`flex items-center gap-2.5 rounded-2xl bg-white px-3 py-2 shadow-sm ${ready ? 'ring-2 ring-rose-400' : ''}`}>
              <span aria-hidden className="text-[22px]">{quest.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[12px] font-bold">
                  <span className="truncate">{quest.task}</span>
                  <span className="shrink-0 rounded-full px-1.5 text-[9px] text-white" style={{ background: prize.color }}>{prize.name}</span>
                </p>
                <div className="my-1 h-1.5 overflow-hidden rounded-full bg-black/10">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.min(100, (have / quest.goal) * 100)}%` }} />
                </div>
                <p className="flex items-center gap-2 text-[11px] text-neutral-500">
                  <span className="tabular-nums">{Math.min(have, quest.goal)}/{quest.goal}</span>
                  <b className="text-neutral-700"><Coin /> {prize.gold}{prize.gems > 0 && ` · 💎 ${prize.gems}`} · 🎲</b>
                  <span className="ml-auto text-black/35">Đã xong {done} lần</span>
                </p>
              </div>
              <button type="button" aria-label={`Nhận quà: ${quest.task}`} className="garden-button bg-linear-to-b from-pink-400 to-rose-500 px-3 py-1 tabular-nums"
                disabled={!ready} onClick={() => void act({ type: 'claim', quest: quest.id })}>Nhận{waiting > 1 && ` ×${waiting}`}</button>
            </li>
          )
        })}
      </ul>
    </Popup>
  )
}
