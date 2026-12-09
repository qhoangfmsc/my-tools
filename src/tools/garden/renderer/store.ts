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
  /** Changing a customisation: shows at once then saves. */
  change(patch: Partial<Options>): Promise<void>
  /** The small window open over the game screen. */
  popup: PopupName | null
  /** The gift being shown off. */
  loot: Loot | null
  forecast: Forecast | null
  weatherError: string
  loading: boolean
  init(): Promise<void>
  open(popup: PopupName | null): void
  /** Returns the new state, or null when it cannot be done. If there is a gift show it, unless `quiet`. */
  act(action: Action, quiet?: boolean): Promise<Garden | null>
  show(loot: Loot | null): void
  loadWeather(fresh?: boolean): Promise<void>
  /** Choose a city, or HERE to detect the current location. */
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
    // The first time entering the garden, the gift is the first plant.
    set({ garden, options, loot: garden.loot })
    // Caring for the plant from the widget also changes the garden screen, and a gift (level-up) is shown off.
    api.onChange((next) => set({ garden: next, ...(next.loot ? { loot: next.loot } : {}) }))
    // Do not wait: with no network the garden still opens.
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
      // Changing city midway drops the old result.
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

/** Real time, ticking every second for the countdown and the clock to run. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}
