import { speciesById } from '../../shared/catalog'
import { Pot } from '../art/Pot'
import { useGarden } from '../store'
import { Popup, RarityTag, rarityBorder } from './bits'

/** Túi hạt: gieo lần lượt theo thứ tự nhận được. */
export function Bag() {
  const bag = useGarden((s) => s.garden.bag)
  return (
    <Popup title="Túi hạt">
      {bag.length === 0 ? (
        <p className="py-4 text-center text-[13px]">Túi trống trơn 🕳️<br />Quay thưởng, điểm danh hoặc ghé tiệm để kiếm hạt nha.</p>
      ) : (
        <>
          <p className="text-center text-[12px] text-neutral-500">Hạt được gieo lần lượt từ đầu túi.</p>
          <ul className="mt-2 grid grid-cols-3 gap-2 @sm:grid-cols-4">
            {bag.map((id, i) => {
              const species = speciesById.get(id)!
              return (
                <li key={`${i}-${id}`} style={rarityBorder(species.rarity)} className="flex flex-col items-center gap-0.5 rounded-[18px] border-[3px] bg-white p-1.5 text-center">
                  <Pot species={species} stage={4} className="h-14 w-full" />
                  <span className="text-[11px] font-bold">{species.name}</span>
                  <RarityTag rarity={species.rarity} />
                  {i === 0 && <span className="text-[10px] font-bold text-leaf">Gieo kế tiếp</span>}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Popup>
  )
}
