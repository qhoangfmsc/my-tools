import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { errorText, reportError } from '../../../core/renderer/store'
import { EMPTY, type Action, type Garden, type Loot } from '../shared/game'
import { DEFAULT_OPTIONS, type Options } from '../shared/options'
import { HERE, type Forecast } from '../shared/weather'
import { api } from './api'

export type PopupName = 'checkin' | 'wheel' | 'shop' | 'album' | 'bag' | 'weather' | 'settings' | 'skills' | 'goals' | 'share' | 'helplog'

interface State {
  garden: Garden
  options: Options
  /** Đổi tuỳ chỉnh: hiện ngay rồi mới lưu. */
  change(patch: Partial<Options>): Promise<void>
  /** Cửa sổ nhỏ đang mở trên màn game. */
  popup: PopupName | null
  /** Quà đang khoe. */
  loot: Loot | null
  forecast: Forecast | null
  weatherError: string
  loading: boolean
  init(): Promise<void>
  open(popup: PopupName | null): void
  /** Trả về trạng thái mới, hoặc null khi không làm được. Có quà thì khoe, trừ khi `quiet`. */
  act(action: Action, quiet?: boolean): Promise<Garden | null>
  show(loot: Loot | null): void
  loadWeather(fresh?: boolean): Promise<void>
  /** Chọn thành phố, hoặc HERE để dò vị trí hiện tại. */
  chooseCity(city: string): Promise<void>
}

export const useGarden = create<State>((set, get) => ({
  garden: EMPTY,
  options: DEFAULT_OPTIONS,
  popup: null,
  loot: null,
  forecast: null,
  weatherError: '',
  loading: false,

  async init() {
    const [garden, options] = await Promise.all([api.state.get(), api.options.get()])
    // Lần đầu vào vườn thì có quà là cây đầu tiên.
    set({ garden, options, loot: garden.loot })
    // Chăm cây từ widget thì màn vườn cũng đổi theo, có quà (lên cấp) thì khoe.
    api.onChange((next) => set({ garden: next, ...(next.loot ? { loot: next.loot } : {}) }))
    // Không chờ: mất mạng thì vườn vẫn mở được.
    void get().loadWeather()
  },

  open: (popup) => set({ popup }),

  async change(patch) {
    set({ options: { ...get().options, ...patch } })
    try {
      await api.options.set(patch)
    } catch (error) {
      reportError(error)
    }
  },
  show: (loot) => set({ loot }),

  async act(action, quiet = false) {
    try {
      const garden = await api.state.act(action)
      set({ garden, ...(!quiet && garden.loot ? { loot: garden.loot } : {}) })
      return garden
    } catch (error) {
      reportError(error)
      return null
    }
  },

  async loadWeather(fresh = false) {
    const city = get().garden.city
    set({ loading: true, weatherError: '' })
    try {
      const forecast = await api.weather.get(fresh)
      // Đổi thành phố giữa chừng thì bỏ kết quả cũ.
      if (forecast.city === get().garden.city) set({ forecast, loading: false })
    } catch (error) {
      if (city === get().garden.city) set({ weatherError: errorText(error), loading: false })
    }
  },

  async chooseCity(city) {
    if (city === HERE) {
      set({ loading: true })
      try {
        set({ garden: await api.location.use() })
      } catch (error) {
        set({ loading: false })
        return reportError(error)
      }
    } else if (!(await get().act({ type: 'city', city }))) return
    set({ forecast: null })
    await get().loadWeather()
  }
}))

/** Giờ thật, nhảy từng giây để đếm ngược và đồng hồ chạy. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}
