import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import { mergeMessages } from '../../../core/shared/chat'
import type { LanMessage, LanStatus } from '../../../core/shared/lan'
import { api } from './api'

interface Store {
  status: LanStatus | null
  /** The room being viewed. */
  current: string | null
  /** Messages of each room that has been opened. */
  messages: Record<string, LanMessage[]>
  /** The server is being turned on or off. */
  switching: boolean
  init(): Promise<void>
  select(roomId: string): Promise<void>
  setRunning(on: boolean): Promise<void>
  say(roomId: string, text: string): Promise<void>
  act(work: () => Promise<unknown>): Promise<void>
}

let listening = false

export const useChatRoom = create<Store>((set, get) => ({
  status: null,
  current: null,
  messages: {},
  switching: false,
  init: async () => {
    if (!listening) {
      listening = true
      api.onEvent((event) => {
        if (event.type === 'status') set({ status: event.status })
        else if (event.type === 'cleared') set((s) => ({ messages: { ...s.messages, [event.roomId]: [] } }))
        // A room that is not open yet keeps no messages; opening it loads the whole history.
        else if (get().messages[event.message.roomId]) set((s) => ({ messages: { ...s.messages, [event.message.roomId]: mergeMessages(s.messages[event.message.roomId] ?? [], [event.message]) } }))
      })
    }
    try {
      const status = await api.status()
      set({ status })
      const first = status.rooms.find((r) => r.online) ?? status.rooms[0]
      if (first && !get().current) await get().select(first.id)
    } catch (error) {
      reportError(error)
    }
  },
  select: async (roomId) => {
    set({ current: roomId })
    try {
      const history = await api.history(roomId)
      set((s) => ({ messages: { ...s.messages, [roomId]: mergeMessages(history, s.messages[roomId] ?? []) } }))
    } catch (error) {
      reportError(error)
    }
  },
  setRunning: async (on) => {
    set({ switching: true })
    try {
      const status = await (on ? api.start() : api.stop())
      set({ status })
      const { current } = get()
      const first = status.rooms.find((r) => r.online) ?? status.rooms[0]
      if (first && (!current || !status.rooms.some((r) => r.id === current))) await get().select(first.id)
    } catch (error) {
      reportError(error)
    } finally {
      set({ switching: false })
    }
  },
  say: async (roomId, text) => {
    try {
      await api.say(roomId, text)
    } catch (error) {
      reportError(error)
    }
  },
  act: async (work) => {
    try {
      await work()
    } catch (error) {
      reportError(error)
    }
  }
}))
