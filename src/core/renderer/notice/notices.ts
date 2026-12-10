import { create } from 'zustand'
import { NOTICE_SLOTS } from '../../shared/chat'
import { playChime } from './chime'

/** How long a notice stays before sliding away by itself (ms). */
const SHOW_MS = 5000

interface Notice {
  id: number
  title: string
  body: string
  /** Notices with a tag are skipped while a screen is watching that tag (e.g. the chat being read at its newest message). */
  tag?: string
  /** Tapping the notice. */
  open?: () => void
}

interface Notices {
  shown: Notice[]
  watching: string[]
  /** Shows new notices (only the newest `NOTICE_SLOTS` stay) and rings once unless `chime` is off; returns false if all were skipped. */
  push(notices: Omit<Notice, 'id'>[], chime?: boolean): boolean
  close(id: number): void
  /** A screen says it is (or stops) showing what this tag is about, so its notices are not needed. */
  watch(tag: string, on: boolean): void
}

let nextId = 0

/** In-page notices sliding down from the top, shared by the app and the web page (each has its own copy of this store). */
export const useNotices = create<Notices>((set, get) => ({
  shown: [],
  watching: [],
  push(notices, chime = true) {
    const fresh = notices.filter((n) => !n.tag || !get().watching.includes(n.tag)).map((n) => ({ ...n, id: ++nextId }))
    if (fresh.length === 0) return false
    set((s) => ({ shown: [...s.shown, ...fresh].slice(-NOTICE_SLOTS) }))
    for (const notice of fresh) setTimeout(() => get().close(notice.id), SHOW_MS)
    if (chime) playChime()
    return true
  },
  close: (id) => set((s) => ({ shown: s.shown.filter((n) => n.id !== id) })),
  watch: (tag, on) => set((s) => ({ watching: on ? [...s.watching.filter((t) => t !== tag), tag] : s.watching.filter((t) => t !== tag) }))
}))
