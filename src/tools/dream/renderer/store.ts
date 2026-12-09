import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { FrameRef } from '../shared/story'
import { DEFAULT_SETTINGS, type Dream, type Settings } from '../shared/types'
import { api } from './api'
import { shrink } from './images'

/** Đoạn khung đang chọn trong popup nhạc nền hoặc màu nền; `was` là đoạn cũ đang sửa. */
export interface Draft { kind: 'music' | 'paper'; from: number; to: number; value: string; was?: { from: number; to: number } }

interface Store {
  dreams: Dream[]
  settings: Settings
  dreamId: string | null
  query: string
  tab: 'dreams' | 'people'
  /** Chỗ bắt đầu xem (phần và trang trong phần); null là không mở truyện. */
  reading: { partId: string; page: number } | null
  /** Popup chọn đoạn đang mở; null là không mở. */
  picking: Draft | null
  setPicking(picking: Draft | null): void
  /** Phần đang được vẽ và số khung Claude đã viết tới. */
  drawing: { partId: string; panels: number } | null
  /** Tăng sau mỗi lần vẽ để đọc lại mức dùng Claude. */
  usageVersion: number
  init(): Promise<void>
  select(id: string | null): void
  setQuery(query: string): void
  read(partId: string | null, page?: number): void
  openTab(tab: Store['tab']): void
  create(): Promise<void>
  remove(id: string): Promise<void>
  /** Chạy một việc sửa giấc mơ rồi nhận bản mới nhất. */
  change(work: () => Promise<Dream>): Promise<void>
  addImages(dreamId: string, partId: string, files: File[]): Promise<void>
  draw(dreamId: string, partId: string, fix?: string, frames?: FrameRef[]): Promise<boolean>
  cancel(): void
  saveSettings(patch: Partial<Settings>): Promise<void>
  /** Đưa file âm thanh vào kho; trả về mã tham chiếu "file:<id>", hoặc null nếu không được. */
  addSound(file: File): Promise<string | null>
  removeSound(id: string): Promise<void>
}

export const useDream = create<Store>((set, get) => ({
  dreams: [], settings: DEFAULT_SETTINGS, dreamId: null, query: '', tab: 'dreams', reading: null, picking: null, drawing: null, usageVersion: 0,
  setPicking: (picking) => set({ picking }),
  async init() {
    api.onProgress(({ partId, panels }) => get().drawing?.partId === partId && set({ drawing: { partId, panels } }))
    const [dreams, settings] = await Promise.all([api.dreams.list(), api.settings.get()])
    set({ dreams, settings })
  },
  select: (dreamId) => set({ dreamId, reading: null, picking: null }),
  setQuery: (query) => set({ query }),
  read: (partId, page = 0) => set({ reading: partId ? { partId, page } : null, picking: null }),
  openTab: (tab) => set({ tab, reading: null, picking: null }),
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
  async draw(dreamId, partId, fix = '', frames = []) {
    if (get().drawing) return false
    set({ drawing: { partId, panels: 0 } })
    try {
      const next = await api.parts.draw(dreamId, partId, fix, frames)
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
  async addSound(file) {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      // Giải mã thử trước khi lưu, để file hỏng không nằm lại trong kho.
      await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes.slice().buffer).catch(() => {
        throw new Error(`Không đọc được "${file.name}". Hãy dùng mp3, m4a, wav hoặc ogg`)
      })
      const settings = await api.files.add(file.name.replace(/\.\w+$/, '').slice(0, 120) || 'Âm thanh', bytes)
      set({ settings })
      return `file:${settings.files.at(-1)!.id}`
    } catch (error) {
      reportError(error)
      return null
    }
  },
  async removeSound(id) {
    try {
      set({ settings: await api.files.remove(id) })
    } catch (error) {
      reportError(error)
    }
  },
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
