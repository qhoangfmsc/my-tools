import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import { DEFAULT_SETTINGS, type Dream, type Settings } from '../shared/types'
import { api } from './api'
import { shrink } from './images'

interface Store {
  dreams: Dream[]
  settings: Settings
  dreamId: string | null
  query: string
  tab: 'dreams' | 'people'
  /** Phần bắt đầu xem; null là không mở truyện. */
  reading: string | null
  /** Phần đang được vẽ và số khung Claude đã viết tới. */
  drawing: { partId: string; panels: number } | null
  /** Tăng sau mỗi lần vẽ để đọc lại mức dùng Claude. */
  usageVersion: number
  init(): Promise<void>
  select(id: string | null): void
  setQuery(query: string): void
  read(partId: string | null): void
  openTab(tab: Store['tab']): void
  create(): Promise<void>
  remove(id: string): Promise<void>
  /** Chạy một việc sửa giấc mơ rồi nhận bản mới nhất. */
  change(work: () => Promise<Dream>): Promise<void>
  addImages(dreamId: string, partId: string, files: File[]): Promise<void>
  draw(dreamId: string, partId: string, fix?: string): Promise<boolean>
  cancel(): void
  saveSettings(patch: Partial<Settings>): Promise<void>
}

export const useDream = create<Store>((set, get) => ({
  dreams: [], settings: DEFAULT_SETTINGS, dreamId: null, query: '', tab: 'dreams', reading: null, drawing: null, usageVersion: 0,
  async init() {
    api.onProgress(({ partId, panels }) => get().drawing?.partId === partId && set({ drawing: { partId, panels } }))
    const [dreams, settings] = await Promise.all([api.dreams.list(), api.settings.get()])
    set({ dreams, settings })
  },
  select: (dreamId) => set({ dreamId, reading: null }),
  setQuery: (query) => set({ query }),
  read: (reading) => set({ reading }),
  openTab: (tab) => set({ tab, reading: null }),
  async create() {
    try {
      const dream = await api.dreams.create()
      set((s) => ({ dreams: [dream, ...s.dreams], dreamId: dream.id, query: '' }))
    } catch (error) {
      reportError(error)
    }
  },
  async remove(id) {
    try {
      await api.dreams.delete(id)
      set((s) => ({ dreams: s.dreams.filter((d) => d.id !== id), dreamId: s.dreamId === id ? null : s.dreamId }))
    } catch (error) {
      reportError(error)
    }
  },
  async change(work) {
    try {
      const next = await work()
      set((s) => ({ dreams: s.dreams.map((d) => (d.id === next.id ? next : d)) }))
    } catch (error) {
      reportError(error)
    }
  },
  async addImages(dreamId, partId, files) {
    for (const file of files.filter((f) => f.type.startsWith('image/'))) {
      await get().change(async () => api.images.add(dreamId, partId, await shrink(file)))
    }
  },
  async draw(dreamId, partId, fix = '') {
    if (get().drawing) return false
    set({ drawing: { partId, panels: 0 } })
    try {
      const next = await api.parts.draw(dreamId, partId, fix)
      set((s) => ({ dreams: s.dreams.map((d) => (d.id === next.id ? next : d)) }))
      return true
    } catch (error) {
      // Người dùng tự bấm dừng thì không báo lỗi.
      if (!(error as Error).message.includes('Đã hủy')) reportError(error)
      return false
    } finally {
      set((s) => ({ drawing: null, usageVersion: s.usageVersion + 1 }))
    }
  },
  cancel: () => void api.parts.cancel(),
  async saveSettings(patch) {
    // Đổi ngay trên màn hình, để kéo bảng màu không bị giật.
    set((s) => ({ settings: { ...s.settings, ...patch } }))
    try {
      await api.settings.update(patch)
    } catch (error) {
      reportError(error)
    }
  }
}))
