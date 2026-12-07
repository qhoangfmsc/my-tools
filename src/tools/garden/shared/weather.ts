/** Thời tiết và buổi trong ngày. */

export interface City { id: string; name: string; lat: number; lon: number }

export const CITIES: readonly City[] = [
  { id: 'hcm', name: 'TP. Hồ Chí Minh', lat: 10.78, lon: 106.7 },
  { id: 'hanoi', name: 'Hà Nội', lat: 21.03, lon: 105.85 },
  { id: 'danang', name: 'Đà Nẵng', lat: 16.05, lon: 108.21 },
  { id: 'haiphong', name: 'Hải Phòng', lat: 20.86, lon: 106.68 },
  { id: 'cantho', name: 'Cần Thơ', lat: 10.04, lon: 105.78 },
  { id: 'bienhoa', name: 'Biên Hòa', lat: 10.95, lon: 106.82 },
  { id: 'thudaumot', name: 'Thủ Dầu Một', lat: 10.98, lon: 106.65 },
  { id: 'vungtau', name: 'Vũng Tàu', lat: 10.35, lon: 107.08 },
  { id: 'nhatrang', name: 'Nha Trang', lat: 12.24, lon: 109.19 },
  { id: 'dalat', name: 'Đà Lạt', lat: 11.94, lon: 108.44 },
  { id: 'buonmathuot', name: 'Buôn Ma Thuột', lat: 12.67, lon: 108.04 },
  { id: 'pleiku', name: 'Pleiku', lat: 13.98, lon: 108.0 },
  { id: 'quynhon', name: 'Quy Nhơn', lat: 13.78, lon: 109.22 },
  { id: 'hue', name: 'Huế', lat: 16.46, lon: 107.59 },
  { id: 'vinh', name: 'Vinh', lat: 18.68, lon: 105.68 },
  { id: 'thanhhoa', name: 'Thanh Hóa', lat: 19.81, lon: 105.78 },
  { id: 'halong', name: 'Hạ Long', lat: 20.95, lon: 107.08 },
  { id: 'sapa', name: 'Sa Pa', lat: 22.34, lon: 103.84 },
  { id: 'phanthiet', name: 'Phan Thiết', lat: 10.93, lon: 108.1 },
  { id: 'longxuyen', name: 'Long Xuyên', lat: 10.39, lon: 105.44 },
  { id: 'rachgia', name: 'Rạch Giá', lat: 10.01, lon: 105.08 },
  { id: 'camau', name: 'Cà Mau', lat: 9.18, lon: 105.15 }
]

export const DEFAULT_CITY = 'hcm'
/** Mã của lựa chọn "vị trí hiện tại". */
export const HERE = 'here'
/** Vị trí dò được theo mạng. */
export interface Spot { name: string; lat: number; lon: number }
export const cityById = new Map(CITIES.map((c) => [c.id, c]))

/** Nơi đang xem thời tiết. */
export function placeOf(city: string, spot: Spot | null): City {
  if (city === HERE && spot) return { id: HERE, ...spot }
  return cityById.get(city) ?? cityById.get(DEFAULT_CITY)!
}

export type Sky = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'

export const SKY_NAMES: Record<Sky, string> = {
  clear: 'Trời quang',
  cloudy: 'Nhiều mây',
  fog: 'Sương mù',
  rain: 'Có mưa',
  snow: 'Có tuyết',
  storm: 'Mưa dông'
}

/** Mã thời tiết WMO mà Open-Meteo trả về. */
export function skyOf(code: number): Sky {
  if (code >= 95) return 'storm'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 51) return 'rain'
  if (code >= 45) return 'fog'
  return code >= 2 ? 'cloudy' : 'clear'
}

export interface Forecast {
  city: string
  /** Lúc lấy dữ liệu (ms). */
  at: number
  now: { temp: number; feels: number; humidity: number; sky: Sky }
  hours: { time: string; temp: number; sky: Sky; rain: number }[]
  /** Hôm nay và ngày mai. */
  days: { date: string; min: number; max: number; sky: Sky; rain: number }[]
}

export type Period = 'morning' | 'noon' | 'afternoon' | 'night'

export function periodOf(hour: number): Period {
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 15) return 'noon'
  return hour >= 15 && hour < 18 ? 'afternoon' : 'night'
}

export const PERIOD_NAMES: Record<Period, string> = { morning: 'Buổi sáng', noon: 'Buổi trưa', afternoon: 'Buổi chiều', night: 'Buổi tối' }
