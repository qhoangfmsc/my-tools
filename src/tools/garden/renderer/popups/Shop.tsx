import { useState, type ReactNode } from 'react'
import { BASIC_ODDS, DECOR, FERTILIZER_PRICE, PACKS, RARITIES, type Decor, type DecorKind, type Price } from '../../shared/catalog'
import { affords, owns } from '../../shared/game'
import { POTS } from '../../shared/pots'
import { Pot } from '../art/Pot'
import { Pet } from '../art/Pet'
import { Corner, Lamp } from '../art/Furniture'
import { FLOORS, WALLS } from '../art/Room'
import { useGarden } from '../store'
import { Coin, Popup, PriceTag, RarityTag } from './bits'
import { PotEffect, PotMeter, UsePot } from './potBits'
import { Hint } from './Hint'

const SECTIONS = [['goods', 'Hạt'], ['pot', 'Chậu'], ['wall', 'Tường'], ['floor', 'Sàn'], ['lamp', 'Đèn'], ['pet', 'Thú cưng'], ['corner', 'Đồ lớn']] as const
type Section = (typeof SECTIONS)[number][0]

function BuyButton({ price, onBuy }: { price: Price; onBuy: () => void }) {
  const enough = useGarden((s) => affords(s.garden, price))
  return (
    <button type="button" className="garden-button bg-linear-to-b from-emerald-400 to-emerald-600 px-3 py-1 text-[12px]" disabled={!enough} title={enough ? 'Mua' : 'Chưa đủ tiền'} onClick={onBuy}>
      <PriceTag price={price} />
    </button>
  )
}

const Item = ({ children }: { children: ReactNode }) => (
  <li className="flex flex-col items-center gap-1 rounded-2xl bg-white p-1.5 text-center shadow-sm">{children}</li>
)

const Art = ({ children }: { children: ReactNode }) => <span aria-hidden className="grid h-16 place-items-center text-[40px]">{children}</span>

/** Chance of each tier when receiving a random seed. */
function SeedOdds() {
  return (
    <>
      <table className="w-full">
        <thead><tr className="text-neutral-400"><th className="text-left font-normal">Bậc</th>{PACKS.map((p) => <th key={p.id} className="text-right font-normal">{p.id === 'basic' ? 'Thường' : 'Xịn'}</th>)}</tr></thead>
        <tbody>
          {RARITIES.filter((rarity) => rarity.odds).map((rarity) => (
            <tr key={rarity.id}>
              <td><span className="mr-1.5 inline-block size-2.5 rounded-full border border-black/15" style={{ background: rarity.color }} />{rarity.name}</td>
              {PACKS.map((p) => <td key={p.id} className="text-right font-bold">{p.odds[rarity.id] ? `${p.odds[rarity.id]}%` : '–'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1.5 text-[10px] text-neutral-400">Các cây cùng bậc chia đều. Hạt từ điểm danh, thành tựu, thu hoạch theo cột Thường. Legend, Mythic chỉ có ở vòng quay.</p>
    </>
  )
}

function Goods() {
  const { garden, act } = useGarden()
  return (
    <>
      {PACKS.map((pack) => (
        <Item key={pack.id}>
          <Art>{pack.id === 'fancy' ? '🎁' : '👝'}</Art>
          <span className="text-[12px] font-bold">{pack.name}</span>
          <span className="text-[10px] text-neutral-500">{pack.hint}</span>
          <BuyButton price={pack.price} onBuy={() => void act({ type: 'buyPack', id: pack.id })} />
        </Item>
      ))}
      <Item>
        <Art>🧪</Art>
        <span className="text-[12px] font-bold">Phân bón</span>
        <span className="text-[10px] text-neutral-500">Bớt nửa thời gian · có {garden.fertilizer}</span>
        <BuyButton price={FERTILIZER_PRICE} onBuy={() => void act({ type: 'buyFertilizer' })} />
      </Item>
    </>
  )
}

function Preview({ item }: { item: Decor }) {
  if (item.kind === 'pot') return <Pot skin={item.id} bare className="h-16 w-full" />
  if (item.kind === 'lamp') return <Lamp id={item.id} className="h-16 w-full" />
  if (item.kind === 'pet') return <Pet id={item.id} mood="sit" className="h-16 w-full" />
  if (item.kind === 'corner') return <Corner id={item.id} className="h-16 w-full" />
  return <span className="block h-16 w-full rounded-xl" style={(item.kind === 'wall' ? WALLS : FLOORS)[item.id]} />
}

/** Chance of each tier when gifted any pot. */
function PotOdds() {
  return (
    <>
      <ul className="space-y-1">
        {RARITIES.filter((rarity) => BASIC_ODDS[rarity.id]).map((rarity) => (
          <li key={rarity.id} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border border-black/15" style={{ background: rarity.color }} />
            <span className="flex-1">{rarity.name}</span>
            <b>{BASIC_ODDS[rarity.id]}%</b>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[10px] text-neutral-400">Khi được tặng chậu từ điểm danh, thành tựu, vòng quay (ô "Chậu"). Legend, Mythic chỉ có ở hai ô riêng của vòng quay.</p>
    </>
  )
}

/** Extra pots can be bought to level up; Epic is an event gift, Legend and Mythic come only from the wheel. */
function PotsForSale() {
  const act = useGarden((s) => s.act)
  return DECOR.filter((d) => d.kind === 'pot').map((item) => (
    <Item key={item.id}>
      <Preview item={item} />
      <span className="text-[11px] leading-tight font-bold">{item.name}</span>
      <RarityTag rarity={POTS[item.id]!.rarity} />
      <PotEffect id={item.id} />
      <span className="mt-auto" />
      <PotMeter id={item.id} />
      <UsePot id={item.id} />
      {typeof item.price === 'object' && item.price && <BuyButton price={item.price} onBuy={() => void act({ type: 'buyDecor', id: item.id })} />}
    </Item>
  ))
}

function Decorations({ kind }: { kind: DecorKind }) {
  const { garden, act } = useGarden()
  return DECOR.filter((d) => d.kind === kind).map((item) => (
    <Item key={item.id}>
      <Preview item={item} />
      <span className="text-[11px] leading-tight font-bold">{item.name}</span>
      {item.note && <span className="text-[9px] leading-tight text-neutral-400">{item.note}</span>}
      <span className="mt-auto" />
      {garden.decor[kind] === item.id ? <span className="py-1 text-[11px] font-bold text-leaf">✔ Đang dùng</span>
        : owns(garden, item.id) ? <button type="button" className="garden-button bg-linear-to-b from-sky-400 to-sky-600 px-3 py-1 text-[12px]" onClick={() => void act({ type: 'equip', id: item.id })}>Dùng</button>
          : <BuyButton price={item.price as Price} onBuy={() => void act({ type: 'buyDecor', id: item.id })} />}
    </Item>
  ))
}

export function Shop() {
  const [section, setSection] = useState<Section>('goods')
  const { gold, gems } = useGarden((s) => s.garden)
  return (
    <Popup title="Tiệm vườn" tall>
      <div className="flex h-full flex-col">
        <p className="mb-2 text-right text-[13px] font-bold"><Coin /> {gold} · 💎 {gems}</p>
        <div className="grid grid-cols-4 gap-1">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={section === id} className={`chip justify-center px-1 ${section === id ? 'chip-on' : ''}`} onClick={() => setSection(id)}>{label}</button>
          ))}
        </div>
        {/* This line always takes space so changing sections does not make the grid jump up and down. */}
        <div className="flex h-7 items-center justify-end">{section === 'goods' && <Hint label="Tỉ lệ hạt giống"><SeedOdds /></Hint>}
          {section === 'pot' && <Hint label="Tỉ lệ chậu cây"><PotOdds /></Hint>}</div>
        {/* Only the list scrolls; changing sections goes back to the top of the list. */}
        <ul key={section} className={`scroll grid min-h-0 flex-1 content-start gap-2 overflow-y-auto pb-1 ${section === 'goods' ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {section === 'goods' ? <Goods /> : section === 'pot' ? <PotsForSale /> : <Decorations kind={section} />}
        </ul>
      </div>
    </Popup>
  )
}
