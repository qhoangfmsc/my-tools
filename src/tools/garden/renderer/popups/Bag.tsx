import { speciesById } from '../../shared/catalog'
import { nextSeedAt } from '../../shared/game'
import { Pot } from '../art/Pot'
import { useGarden } from '../store'
import { Popup, RarityTag, rarityBorder } from './bits'

/** Seed bag: there is always exactly one seed selected to sow next, by default the first seed in the bag. */
export function Bag() {
  const { garden, act } = useGarden()
  const { bag } = garden
  const next = nextSeedAt(garden)
  return (
    <Popup title="Túi hạt">
      {bag.length === 0 ? (
        <p className="py-4 text-center text-[13px]">Túi trống trơn 🕳️<br />Quay thưởng, điểm danh hoặc ghé tiệm để kiếm hạt nha.</p>
      ) : (
        <>
          <p className="text-center text-[12px] text-neutral-500">Bấm vào hạt muốn trồng tiếp.</p>
          <ul className="mt-2 grid grid-cols-3 gap-2 @sm:grid-cols-4">
            {bag.map((id, i) => {
              const species = speciesById.get(id)!
              const chosen = i === next
              return (
                <li key={`${i}-${id}`} className="flex">
                  <button type="button" aria-pressed={chosen} aria-label={`Gieo ${species.name} kế tiếp`} style={rarityBorder(species.rarity)}
                    onClick={() => void act({ type: 'pick', species: id })}
                    className={`flex w-full cursor-pointer flex-col items-center gap-0.5 rounded-[18px] border-[3px] p-1.5 text-center transition active:scale-95 ${chosen ? 'bg-leaf-soft ring-2 ring-leaf' : 'bg-white hover:-translate-y-0.5'}`}>
                    <Pot species={species} stage={4} className="h-14 w-full" />
                    <span className="text-[11px] font-bold">{species.name}</span>
                    <RarityTag rarity={species.rarity} />
                    {chosen && <span className="text-[10px] font-bold text-leaf">✓ Gieo kế tiếp</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Popup>
  )
}
