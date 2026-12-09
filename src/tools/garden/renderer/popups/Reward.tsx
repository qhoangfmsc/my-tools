import { decorById, speciesById } from '../../shared/catalog'
import { potCopies, type Loot } from '../../shared/game'
import { potEffect, potLevel, POTS } from '../../shared/pots'
import { SKILLS } from '../../shared/level'
import { Pot } from '../art/Pot'
import { useGarden } from '../store'
import { Coin, RarityTag, rarityBorder } from './bits'

const TITLES: Record<Loot['from'], string> = {
  start: 'Tặng bạn cây đầu tiên! 🌱',
  harvest: 'Thu hoạch xong! 🧺',
  checkin: 'Lụm được quà! 🎉',
  wheel: 'Trúng rồi! 🎡',
  pack: 'Mở túi ra nè! 🎁',
  trade: 'Đổi thành công! 🔁',
  pot: 'Có chậu nè! 🪴',
  goal: 'Đạt thành tựu! 🏆'
}
/** A pot just arrived: brand new, just levelled up or contributed toward levelling up. */
function NewPot({ id }: { id: string }) {
  const { garden, act, show } = useGarden()
  const copies = potCopies(garden, id)
  const { level, into, need } = potLevel(copies)
  const effect = potEffect(id, copies)
  const { rarity } = POTS[id]!
  return (
    <li style={rarityBorder(rarity)} className="flex w-32 flex-col items-center gap-0.5 rounded-[20px] border-[3px] bg-white p-2">
      <Pot skin={id} bare className="h-20 w-full" />
      <span className="text-[13px] font-bold">{decorById.get(id)!.name}</span>
      <RarityTag rarity={rarity} />
      <span className="text-[12px] font-black text-amber-600">{copies === 1 ? '✨ Chậu mới!' : into === 0 ? `⬆️ Lên cấp ${level}!` : `Cấp ${level} · ${into}/${need}`}</span>
      {effect && <span className="text-[11px] leading-tight font-bold text-violet-600">{effect}</span>}
      {garden.decor.pot !== id && (
        <button type="button" className="garden-button mt-1 bg-linear-to-b from-emerald-400 to-emerald-600 px-3 py-0.5 text-[11px]"
          onClick={() => { show(null); void act({ type: 'equip', id }) }}>Dùng chậu này</button>
      )}
    </li>
  )
}

const CONFETTI = ['#ff5d73', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43']

/** Shows off a gift just received, with confetti. Clicking anywhere closes it. */
export function Reward({ loot }: { loot: Loot }) {
  const { garden, show } = useGarden()
  const boosted = loot.from === 'harvest' ? potEffect(garden.decor.pot, potCopies(garden, garden.decor.pot)) : null
  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-hidden bg-indigo-950/55 p-4" onClick={() => show(null)}>
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} aria-hidden className="garden-confetti pointer-events-none absolute -top-3 h-3 w-2 rounded-sm"
          style={{ left: `${(i * 29) % 100}%`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 9) / 14}s`, '--dx': `${((i * 17) % 80) - 40}px` } as React.CSSProperties} />
      ))}
      <div role="dialog" aria-modal="true" aria-label={TITLES[loot.from]} className="pop max-h-full max-w-[420px] overflow-y-auto rounded-[28px] border-4 border-white bg-[#fffaf0] px-6 py-4 text-center shadow-2xl">
        <h1>{TITLES[loot.from]}</h1>
        <p className="mt-2 flex justify-center gap-4 text-[22px] font-black empty:hidden">
          {loot.gold > 0 && <span><Coin /> {loot.gold}</span>}
          {loot.gems > 0 && <span>💎 {loot.gems}</span>}
          {loot.fertilizer > 0 && <span>🧪 {loot.fertilizer}</span>}
        </p>
        {boosted && <p className="text-[11px] font-bold text-violet-600">🪴 Chậu {decorById.get(garden.decor.pot)!.name}: {boosted}</p>}
        {loot.xp > 0 && <p className="mt-1 text-[13px] font-bold text-amber-600">⭐ +{loot.xp} kinh nghiệm</p>}
        {loot.level !== null && (
          <div className="mt-2 rounded-2xl bg-amber-100 px-3 py-2 text-[12px]">
            <p className="text-[15px] font-black">🎉 Lên cấp {loot.level}!</p>
            {loot.skills.map((skill, i) => <p key={i}>{SKILLS[skill].icon} {SKILLS[skill].detail}</p>)}
          </div>
        )}
        <ul className="mt-2 flex flex-wrap justify-center gap-2 empty:hidden">
          {loot.pots.map((id, i) => <NewPot key={`${i}-${id}`} id={id} />)}
          {loot.seeds.map((id, i) => {
            const species = speciesById.get(id)!
            return (
              <li key={`${i}-${id}`} style={rarityBorder(species.rarity)} className="flex w-28 flex-col items-center gap-0.5 rounded-[20px] border-[3px] bg-white p-2">
                <Pot species={species} stage={4} className="h-20 w-full" />
                <span className="text-[12px] font-bold">{loot.from === 'start' ? species.name : `Hạt ${species.name}`}</span>
                <RarityTag rarity={species.rarity} />
              </li>
            )
          })}
        </ul>
        <button type="button" autoFocus className="garden-button mt-3 bg-linear-to-b from-sky-400 to-sky-600 px-8" onClick={() => show(null)}>
          {loot.from === 'start' ? 'Chăm cây thôi!' : 'Tuyệt vời!'}
        </button>
      </div>
    </div>
  )
}
