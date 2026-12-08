import { useState } from 'react'
import { UsagePanel } from '../../../../core/renderer/components/ui/UsagePanel'
import { dateKey } from '../../../../core/shared/date'
import { decorById, rarityOf, SPECIES, speciesById, type Rarity } from '../../shared/catalog'
import { moodName, petMood } from '../../shared/pet'
import { POTS } from '../../shared/pots'
import { periodOf } from '../../shared/weather'
import { span } from '../format'
import { useGarden, useNow } from '../store'
import { Popup, Tabs } from './bits'
import { OptionsTab } from './OptionsTab'

function Rows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className="rounded-2xl bg-white px-3 py-1 text-[12px] shadow-sm">
      {rows.map(([name, value]) => (
        <div key={name} className="flex justify-between gap-3 border-b border-black/5 py-2 last:border-0">
          <dt className="text-neutral-500">{name}</dt>
          <dd className="text-right font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

const glow = (rarity?: Rarity) => (!rarity || rarity === 'common' || rarity === 'uncommon' ? 'không có hiệu ứng' : `hiệu ứng ${rarityOf(rarity).name}`)

export function Settings() {
  const { garden, forecast, act, open } = useGarden()
  const now = useNow()
  const [tab, setTab] = useState<'garden' | 'options' | 'machine'>('garden')
  const [sure, setSure] = useState(false)
  const reset = async () => {
    if (await act({ type: 'reset' })) open(null)
  }
  const [year, month, day] = dateKey(new Date(garden.since)).split('-')
  const sky = forecast?.now.sky ?? 'clear'
  const mood = petMood(periodOf(new Date(now).getHours()), sky)
  const pet = `${decorById.get(garden.decor.pet)!.name} ${moodName(garden.decor.pet, mood)}`
  const plant = garden.plant && speciesById.get(garden.plant.species)!
  return (
    <Popup title="Vườn của bạn" tall>
      <Tabs items={[['garden', '🌱 Vườn'], ['options', '🎛️ Tuỳ chỉnh'], ['machine', '📊 Máy']] as const} current={tab} onSelect={setTab} />
      {tab === 'options' ? <OptionsTab /> : tab === 'machine' ? (
        <>
          <UsagePanel />
          <p className="mt-3 mb-1.5 text-[12px] font-bold">Đang chạy trong vườn</p>
          <Rows rows={[
            ['Cây', plant ? `${plant.name}, ${glow(plant.rarity)}` : 'Chậu trống'],
            ['Chậu', `${decorById.get(garden.decor.pot)!.name}, ${glow(POTS[garden.decor.pot]?.rarity)}`],
            ['Thú cưng', pet],
            ['Ngoài cửa sổ', ['rain', 'storm', 'snow'].includes(sky) ? 'Mây và mưa/tuyết rơi' : 'Mây trôi'],
            ['Chạy nền', 'Xem việc cần nhắc mỗi phút'],
            ['Mạng', 'Hỏi thời tiết, 30 phút một lần']
          ]} />
          <p className="mt-2 text-[10px] text-neutral-400">CPU và RAM là của cả app trong lúc mở vườn; CPU tính theo một nhân. GPU là của cả máy, macOS không cho đo riêng.</p>
        </>
      ) : (
        <>
          <Rows rows={[
            ['Bắt đầu trồng', `${day}/${month}/${year}`],
            ['Đã làm vườn được', span(now - garden.since)],
            ['Cây đã thu hoạch', `${Object.values(garden.album).reduce((sum, entry) => sum + entry.grown, 0)} cây`],
            ['Loại đã sưu tầm', `${SPECIES.filter((s) => garden.album[s.id]).length}/${SPECIES.length}`],
            ['Đang trồng', plant ? plant.name : 'Chậu trống'],
            ['Hạt trong túi', `${garden.bag.length} hạt`],
            ['Thú cưng', pet]
          ]} />
          {/* Chiều cao cố định: hỏi lại cũng không làm xô nội dung. */}
          <div className="mt-3 flex h-[76px] flex-col items-center justify-center gap-2 text-center">
            {sure ? (
              <>
                <p className="text-[11px] text-rose-600">Xoá hết cây, hạt, đồ và điểm danh. Không lấy lại được.</p>
                <div className="flex gap-2">
                  <button type="button" className="garden-button bg-rose-600" onClick={() => void reset()}>Xoá và trồng lại</button>
                  <button type="button" className="garden-button bg-slate-400" onClick={() => setSure(false)}>Giữ vườn</button>
                </div>
              </>
            ) : (
              <button type="button" className="cursor-pointer text-[12px] font-bold text-rose-600 underline" onClick={() => setSure(true)}>Trồng lại vườn mới</button>
            )}
          </div>
        </>
      )}
    </Popup>
  )
}
