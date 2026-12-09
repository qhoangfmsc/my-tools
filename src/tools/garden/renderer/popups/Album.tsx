import { useState } from 'react'
import { DECOR, isTreasure, nextRarity, rarityOf, SPECIES } from '../../shared/catalog'
import { potCopies, spare, TRADE_COST } from '../../shared/game'
import { POTS } from '../../shared/pots'
import { Pot } from '../art/Pot'
import { useGarden } from '../store'
import { Popup, RarityTag, rarityBorder, Tabs } from './bits'
import { PotEffect, PotMeter, UsePot } from './potBits'

const card = 'relative flex flex-col items-center gap-0.5 rounded-[18px] border-[3px] bg-white p-1.5 text-center'

function Plants() {
  const { garden, act } = useGarden()
  const total = Object.values(garden.album).reduce((sum, entry) => sum + entry.grown, 0)
  return (
    <>
      <p className="mb-2 text-center text-[11px] text-neutral-500">Trồng {total} cây · {TRADE_COST} cây trùng đổi 1 hạt bậc trên, tới Epic. Legend, Mythic: 🎡</p>
      <ul className="grid grid-cols-3 gap-2">
        {SPECIES.map((species) => {
          const entry = garden.album[species.id]
          const target = nextRarity(species.rarity)
          return (
            <li key={species.id} style={rarityBorder(species.rarity)} className={card}>
              {entry && <span className="absolute top-1 right-1 rounded-full bg-rose-500 px-1.5 text-[11px] font-black text-white">×{entry.grown}</span>}
              <Pot species={species} stage={4} className={`h-20 w-full ${entry ? '' : 'opacity-25 brightness-0'}`} />
              <span className="text-[11px] font-bold">{entry ? species.name : '???'}</span>
              <RarityTag rarity={species.rarity} />
              {target && !isTreasure(target) && spare(garden, species.id) >= TRADE_COST && (
                <button type="button" className="garden-button mt-1 bg-linear-to-b from-violet-400 to-violet-600 px-2 py-0.5 text-[10px]"
                  title={`Đưa ${TRADE_COST} cây trùng lấy một hạt ${rarityOf(target).name}`} onClick={() => void act({ type: 'trade', species: species.id })}>
                  Đổi {TRADE_COST} → 🌱
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Pots() {
  const garden = useGarden((s) => s.garden)
  return (
    <>
      <p className="mb-2 text-center text-[11px] text-neutral-500">Chỉ chậu đang dùng cho hiệu ứng, mỗi cấp thêm 0,1%. Legend, Mythic: 🎡</p>
      <ul className="grid grid-cols-3 gap-2">
        {DECOR.filter((d) => d.kind === 'pot').map((pot) => (
          <li key={pot.id} style={rarityBorder(POTS[pot.id]!.rarity)} className={card}>
            <Pot skin={pot.id} bare className={`h-16 w-full ${potCopies(garden, pot.id) ? '' : 'opacity-35 grayscale'}`} />
            <span className="text-[11px] leading-tight font-bold">{pot.name}</span>
            <RarityTag rarity={POTS[pot.id]!.rarity} />
            <PotEffect id={pot.id} />
            <span className="mt-auto" />
            <PotMeter id={pot.id} />
            <UsePot id={pot.id} />
          </li>
        ))}
      </ul>
    </>
  )
}

/** Collection book: plants are the main item, pots the second. */
export function Album() {
  const garden = useGarden((s) => s.garden)
  const [tab, setTab] = useState<'plant' | 'pot'>('plant')
  const plants = SPECIES.filter((s) => garden.album[s.id]).length
  const pots = Object.keys(POTS).filter((id) => potCopies(garden, id)).length
  const items = [['plant', `🌱 Cây ${plants}/${SPECIES.length}`], ['pot', `🪴 Chậu ${pots}/${Object.keys(POTS).length}`]] as const
  return (
    <Popup title="Sổ sưu tầm" tall>
      <div className="flex h-full flex-col">
        <Tabs items={items} current={tab} onSelect={setTab} />
        <div key={tab} className="scroll min-h-0 flex-1 overflow-y-auto">{tab === 'plant' ? <Plants /> : <Pots />}</div>
      </div>
    </Popup>
  )
}
