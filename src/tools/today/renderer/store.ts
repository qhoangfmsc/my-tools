import { create } from 'zustand'
import type { Brief } from '../../../core/shared/brief'
import { errorText, reportError } from '../../../core/renderer/store'
import type { News } from '../shared/types'
import { api } from './api'

interface Store {
  news: News | null
  brief: Brief | null
  loading: boolean
  /** A topic, a mini app id or "app" (what is new in Our World). */
  tab: string
  /** The news and the other mini apps, each shown as soon as it is there. */
  load(): Promise<void>
  loadBrief(): Promise<void>
}

export const useToday = create<Store>((set, get) => ({
  news: null,
  brief: null,
  loading: false,
  tab: '',
  async load() {
    void get().loadBrief()
    set({ loading: true })
    try {
      set({ news: await api.news() })
    } catch (error) {
      reportError(errorText(error))
    } finally {
      set({ loading: false })
    }
  },
  async loadBrief() {
    try {
      set({ brief: await api.brief() })
    } catch (error) {
      reportError(errorText(error))
    }
  }
}))
