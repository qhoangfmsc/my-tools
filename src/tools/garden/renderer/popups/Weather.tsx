import { RefreshCw } from 'lucide-react'
import { CITIES, HERE, periodOf, SKY_NAMES } from '../../shared/weather'
import { skyEmoji } from '../format'
import { useGarden } from '../store'
import { Popup } from './bits'

const isNight = (hour: number) => periodOf(hour) === 'night'

export function Weather() {
  const { garden, forecast, weatherError, loading, chooseCity, loadWeather } = useGarden()
  // While viewing the current location, refreshing re-locates too.
  const refresh = () => void (garden.city === HERE ? chooseCity(HERE) : loadWeather(true))
  return (
    <Popup title="Trời hôm nay" tall>
      <div className="flex items-center gap-2">
        <select aria-label="Nơi xem thời tiết" className="field min-w-0 flex-1 text-[12px]" value={garden.city} onChange={(e) => void chooseCity(e.target.value)}>
          <option value={HERE}>📍 Vị trí hiện tại{garden.spot ? ` (${garden.spot.name})` : ''}</option>
          {CITIES.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
        </select>
        <button type="button" className="ib" aria-label="Làm mới dự báo" title="Làm mới" disabled={loading} onClick={refresh}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>
      <p className="mt-1 px-1 text-[10px] text-neutral-400">Vị trí hiện tại được đoán từ địa chỉ mạng (qua ipwho.is), chỉ đúng cỡ thành phố.</p>
      {weatherError && <p role="alert" className="mt-2 rounded-2xl bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{weatherError}</p>}
      {!forecast && !weatherError && <p className="mt-4 text-center text-neutral-500">Đang hỏi ông trời…</p>}
      {forecast && (
        <>
          <p className="mt-2 text-center">
            <span className="text-[40px] font-black">{skyEmoji(forecast.now.sky, isNight(new Date().getHours()))} {Math.round(forecast.now.temp)}°</span>
            <span className="block text-[12px] text-neutral-500">{SKY_NAMES[forecast.now.sky]} · cảm giác {Math.round(forecast.now.feels)}° · ẩm {forecast.now.humidity}%</span>
          </p>
          <ul className="scroll mt-2 flex gap-1.5 overflow-x-auto pb-1.5 [&::-webkit-scrollbar]:h-1">
            {forecast.hours.map((hour) => {
              const at = Number(hour.time.slice(11, 13))
              return (
                <li key={hour.time} className="flex w-12 shrink-0 flex-col items-center rounded-2xl bg-white py-1.5">
                  <span className="text-[10px] text-neutral-500">{at}h</span>
                  <span className="text-[18px]" role="img" aria-label={SKY_NAMES[hour.sky]}>{skyEmoji(hour.sky, isNight(at))}</span>
                  <span className="text-[12px] font-bold">{Math.round(hour.temp)}°</span>
                  <span className="text-[10px] text-sky-600">{hour.rain}%</span>
                </li>
              )
            })}
          </ul>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {forecast.days.map((day, i) => (
              <li key={day.date} className="rounded-2xl bg-white px-2 py-1.5 text-center text-[12px]">
                <p className="font-bold">{i === 0 ? 'Hôm nay' : 'Ngày mai'} {skyEmoji(day.sky)}</p>
                <p className="text-neutral-500">{Math.round(day.min)}–{Math.round(day.max)}° · ☔ {day.rain}%</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-center text-[10px] text-neutral-400">Số liệu: Open-Meteo.com</p>
        </>
      )}
    </Popup>
  )
}
