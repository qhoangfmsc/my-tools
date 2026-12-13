import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { FrameRef } from '../shared/story'
import { DEFAULT_SETTINGS, ME, type Dream, type Part, type Portrait, type Settings, type SoundKind } from '../shared/types'
import { api } from './api'
import { shrink } from './images'

/** A part that "draw part by part" still has to draw. */
export const undrawn = (part: Part) => !!part.text.trim() && !part.pages.length
/** The `drawing.partId` used while Claude splits a plot into parts. */
export const SPLITTING = 'plot'
/** The `drawing.partId` used while Claude writes a plot. */
export const INVENTING = 'invent'

/** The frame range picked in the background music or colour popup; `was` is the old segment being edited. */
export interface Draft { kind: 'music' | 'paper'; from: number; to: number; value: string; was?: { from: number; to: number } }

interface Store {
  /** The character selected in the Characters tab. */
  person: string
  pickPerson(id: string): void
  /** Popup to draw a character from a photo; `result` is sometimes already drawn and awaiting save. */
  portrait: { image: string; busy: boolean; result?: Portrait; error?: string } | null
  openPortrait(file: File): Promise<void>
  drawPortrait(note: string): Promise<void>
  closePortrait(): void
  savePortrait(name: string): Promise<void>
  dreams: Dream[]
  settings: Settings
  dreamId: string | null
  query: string
  tab: 'dreams' | 'people' | 'poses'
  /** Where viewing starts (part and page within the part); null means no story is open. */
  reading: { partId: string; page: number } | null
  /** The range-picker popup that is open; null means none. */
  picking: Draft | null
  setPicking(picking: Draft | null): void
  /** The reference photo open in the popup. */
  viewing: { partId: string; imageId: string } | null
  setViewing(viewing: Store['viewing']): void
  /** The part being drawn and the number of frames Claude has written so far. */
  drawing: { partId: string; panels: number } | null
  /** Increments after each drawing run to re-read Claude usage. */
  usageVersion: number
  init(): Promise<void>
  select(id: string | null): void
  setQuery(query: string): void
  read(partId: string | null, page?: number): void
  openTab(tab: Store['tab']): void
  create(): Promise<void>
  remove(id: string): Promise<void>
  /** Runs one dream edit then receives the latest version. */
  change(work: () => Promise<Dream>): Promise<void>
  addImages(dreamId: string, partId: string, files: File[]): Promise<void>
  draw(dreamId: string, partId: string, fix?: string, frames?: FrameRef[]): Promise<boolean>
  /** Drawing the undrawn parts one after another; `stopping`: stop once the part being drawn is done. */
  batch: { dreamId: string; stopping: boolean } | null
  drawAll(dreamId: string): Promise<void>
  pauseAll(): void
  /** Claude splits the dream's plot into parts. */
  split(dreamId: string): Promise<void>
  /** Claude writes the dream's plot; returns the new plot, or null if it failed or was stopped. */
  invent(dreamId: string): Promise<string | null>
  cancel(): void
  saveSettings(patch: Partial<Settings>): Promise<void>
  /** Puts an audio file into the store; returns the reference "file:<id>", or null if it failed. */
  addSound(file: File, kind: SoundKind): Promise<string | null>
  removeSound(id: string): Promise<void>
}

export const useDream = create<Store>((set, get) => ({
  person: ME,
  portrait: null,
  pickPerson: (person) => set({ person }),
  async openPortrait(file) {
    try {
      set({ portrait: { image: await shrink(file), busy: false } })
    } catch (error) {
      reportError(error)
    }
  },
  async drawPortrait(note) {
    const { portrait, drawing } = get()
    if (!portrait || drawing) return
    const { image } = portrait
    // Marks drawing in progress so the story-drawing buttons lock.
    set({ drawing: { partId: 'portrait', panels: 0 }, portrait: { ...portrait, busy: true, error: undefined } })
    try {
      const result = await api.portrait(image, note)
      if (get().portrait?.image === image) set({ portrait: { image, busy: false, result } })
    } catch (error) {
      // Shown inside the popup, next to the photo, so the reason stays readable.
      const message = (error as Error).message
      if (get().portrait?.image === image) set({ portrait: { ...portrait, busy: false, error: message.includes('Đã hủy') ? undefined : message } })
    } finally {
      set((s) => ({ drawing: null, usageVersion: s.usageVersion + 1 }))
    }
  },
  closePortrait() {
    if (get().portrait?.busy) void api.parts.cancel()
    set({ portrait: null })
  },
  async savePortrait(name) {
    const { portrait, settings, saveSettings } = get()
    if (!portrait?.result) return
    const id = `role-${crypto.randomUUID().slice(0, 8)}`
    set({ portrait: null, person: id })
    await saveSettings({ others: [...settings.others, { id, name: name.trim() || `Nhân vật ${settings.others.length + 1}`, look: DEFAULT_SETTINGS.me, ...portrait.result }] })
  },
  dreams: [], settings: DEFAULT_SETTINGS, dreamId: null, query: '', tab: 'dreams', reading: null, picking: null, viewing: null, drawing: null, batch: null, usageVersion: 0,
  setPicking: (picking) => set({ picking }),
  setViewing: (viewing) => set({ viewing }),
  async init() {
    api.onProgress(({ partId, panels }) => get().drawing?.partId === partId && set({ drawing: { partId, panels } }))
    const [dreams, settings] = await Promise.all([api.dreams.list(), api.settings.get()])
    set({ dreams, settings })
  },
  select: (dreamId) => set({ dreamId, reading: null, picking: null, viewing: null }),
  setQuery: (query) => set({ query }),
  read: (partId, page = 0) => set({ reading: partId ? { partId, page } : null, picking: null }),
  openTab: (tab) => {
    get().closePortrait()
    set({ tab, reading: null, picking: null, viewing: null })
  },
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
      // If the user clicked stop themselves, no error is reported.
      if (!(error as Error).message.includes('Đã hủy')) reportError(error)
      return false
    } finally {
      set((s) => ({ drawing: null, usageVersion: s.usageVersion + 1 }))
    }
  },
  async drawAll(dreamId) {
    if (get().drawing || get().batch) return
    set({ batch: { dreamId, stopping: false } })
    try {
      while (!get().batch?.stopping) {
        const part = get().dreams.find((d) => d.id === dreamId)?.parts.find(undrawn)
        if (!part || !(await get().draw(dreamId, part.id))) break
      }
    } finally {
      set({ batch: null })
    }
  },
  pauseAll: () => set((s) => ({ batch: s.batch && { ...s.batch, stopping: true } })),
  async invent(dreamId) {
    if (get().drawing) return null
    set({ drawing: { partId: INVENTING, panels: 0 } })
    try {
      const next = await api.dreams.invent(dreamId)
      set((s) => ({ dreams: s.dreams.map((d) => (d.id === next.id ? next : d)) }))
      return next.plot ?? ''
    } catch (error) {
      if (!(error as Error).message.includes('Đã hủy')) reportError(error)
      return null
    } finally {
      set((s) => ({ drawing: null, usageVersion: s.usageVersion + 1 }))
    }
  },
  async split(dreamId) {
    if (get().drawing) return
    set({ drawing: { partId: SPLITTING, panels: 0 } })
    try {
      const next = await api.dreams.split(dreamId)
      set((s) => ({ dreams: s.dreams.map((d) => (d.id === next.id ? next : d)) }))
    } catch (error) {
      if (!(error as Error).message.includes('Đã hủy')) reportError(error)
    } finally {
      set((s) => ({ drawing: null, usageVersion: s.usageVersion + 1 }))
    }
  },
  cancel: () => void api.parts.cancel(),
  async addSound(file, kind) {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      // Trial decode before saving, so a corrupt file does not stay in the store.
      await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes.slice().buffer).catch(() => {
        throw new Error(`Không đọc được "${file.name}". Hãy dùng mp3, m4a, wav hoặc ogg`)
      })
      const settings = await api.files.add(file.name.replace(/\.\w+$/, '').slice(0, 120) || 'Âm thanh', bytes, kind)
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
    // Changes on screen at once, so dragging the colour panel is not janky.
    set((s) => ({ settings: { ...s.settings, ...patch } }))
    try {
      await api.settings.update(patch)
    } catch (error) {
      reportError(error)
    }
  }
}))
