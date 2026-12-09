import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import {
  DEFAULT_SETTINGS, type VoiceEvent, type AudioSource, type Message, type RecordingState, type Segment, type Session, type Settings
} from '../shared/types'
import { api } from './api'
import { startCapture, stopCapture } from './capture'

export type View = 'live' | 'sessions' | 'settings'

interface State {
  view: View
  settings: Settings
  sessions: Session[]
  currentId: string | null
  messages: Message[]
  segments: Segment[]
  partials: Partial<Record<AudioSource, string>>
  recording: RecordingState
  recordingSessionId: string | null
  pending: number
  untranslated: string[]
  setView(view: View): void
  init(): Promise<void>
  open(id: string): Promise<void>
  newSession(): Promise<void>
  removeSession(id: string): Promise<void>
  renameSession(id: string, title: string): Promise<void>
  configureSession(id: string, patch: { model?: string; context?: string }): Promise<void>
  selectModel(model: string): Promise<void>
  updateSettings(patch: Partial<Settings>): Promise<void>
  toggleRecord(): Promise<void>
  importFile(): Promise<void>
  send(): Promise<void>
  sendText(text: string): Promise<boolean>
  report(error: unknown): void
  handle(event: VoiceEvent): void
}

let busy = false

export const useVoice = create<State>((set, get) => {
  const guard = async (work: () => Promise<unknown>) => {
    try {
      await work()
      return true
    } catch (error) {
      get().report(error)
      return false
    }
  }
  /** Blocks overlapping presses (button + hotkey) during a state change. */
  const exclusive = async (work: () => Promise<unknown>) => {
    if (busy) return
    busy = true
    await guard(work)
    busy = false
  }
  const finish = async () => {
    stopCapture()
    await api.audio.stop()
  }
  const refresh = async () => set({ sessions: await api.sessions.list() })
  /** The first sentence of a conversation appears in the list at once. */
  const preview = (id: string, text: string) =>
    set((s) => ({ sessions: s.sessions.map((x) => (x.id === id && !x.preview ? { ...x, preview: text } : x)) }))
  const ensureSession = async () => {
    if (!get().currentId) await get().newSession()
    const id = get().currentId
    if (!id) throw new Error('Chưa tạo được session. Xem mục Tình trạng hệ thống trong Cài đặt.')
    return id
  }

  return {
    view: 'live',
    settings: DEFAULT_SETTINGS,
    sessions: [],
    currentId: null,
    messages: [],
    segments: [],
    partials: {},
    recording: 'idle',
    recordingSessionId: null,
    pending: 0,
    untranslated: [],

    setView: (view) => set({ view }),

    async init() {
      await guard(async () => set({ settings: await api.settings.get() }))
      await guard(async () => {
        await refresh()
        const last = localStorage.getItem('session')
        const first = get().sessions.find((s) => s.id === last) ?? get().sessions[0]
        if (first) await get().open(first.id)
      })
    },

    async open(id) {
      await guard(async () => {
        const detail = await api.sessions.open(id)
        localStorage.setItem('session', id)
        set({ currentId: id, messages: detail.messages, segments: detail.segments, partials: {}, view: 'live' })
      })
    },

    async newSession() {
      await guard(async () => {
        const session = await api.sessions.create()
        await refresh()
        await get().open(session.id)
      })
    },

    async removeSession(id) {
      await guard(async () => {
        await api.sessions.delete(id)
        if (get().currentId === id) set({ currentId: null, messages: [], segments: [] })
        await refresh()
      })
    },

    async renameSession(id, title) {
      await guard(async () => {
        await api.sessions.rename(id, title)
        await refresh()
      })
    },

    async configureSession(id, patch) {
      set((s) => ({ sessions: s.sessions.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
      if (!(await guard(() => api.sessions.configure(id, patch)))) await guard(refresh)
    },

    async selectModel(model) {
      await guard(async () => get().configureSession(await ensureSession(), { model }))
    },

    async updateSettings(patch) {
      await guard(async () => set({ settings: await api.settings.update(patch) }))
    },

    toggleRecord: () =>
      exclusive(async () => {
        const { recording, settings } = get()
        // A single button: stops if recording, starts if idle.
        if (recording === 'recording') return finish()
        if (recording !== 'idle') return
        const id = await ensureSession()
        await api.audio.start(id)
        try {
          await startCapture(settings, get().report)
        } catch (error) {
          await api.audio.stop()
          throw error
        }
      }),

    importFile: () => exclusive(async () => api.audio.importFile(await ensureSession())),

    async send() {
      const id = get().currentId
      if (id) await guard(() => api.chat.sendTranscript(id))
    },

    sendText: (text) => guard(async () => api.chat.sendText(await ensureSession(), text)),

    report: reportError,

    handle(event) {
      const { currentId } = get()
      switch (event.type) {
        case 'recording':
          set({ recording: event.state, recordingSessionId: event.sessionId })
          if (event.state !== 'recording') set({ partials: {} })
          if (event.state === 'idle') stopCapture()
          break
        case 'segment':
          preview(event.segment.sessionId, event.segment.content)
          if (event.segment.sessionId === currentId) {
            set((s) => ({
              segments: [...s.segments, event.segment],
              partials: { ...s.partials, [event.segment.source]: undefined }
            }))
          }
          break
        case 'segment-update':
          set((s) => ({ segments: s.segments.map((x) => (x.id === event.segment.id ? { ...event.segment, messageId: x.messageId ?? event.segment.messageId } : x)) }))
          break
        case 'untranslated':
          set((s) => ({ untranslated: [...new Set([...s.untranslated, ...event.ids])] }))
          break
        case 'partial':
          if (event.sessionId === currentId) set((s) => ({ partials: { ...s.partials, [event.source]: event.text } }))
          break
        case 'pending':
          set({ pending: event.count })
          break
        case 'message':
          if (event.message.role === 'User') preview(event.message.sessionId, event.message.content)
          if (event.message.sessionId === currentId) {
            set((s) => ({
              messages: s.messages.some((m) => m.id === event.message.id)
                ? s.messages.map((m) =>
                    m.id !== event.message.id ? m
                      : event.message.status === 'streaming' ? { ...event.message, content: m.content } : event.message)
                : [...s.messages, event.message]
            }))
          }
          break
        case 'delta':
          if (event.sessionId === currentId) {
            set((s) => ({
              messages: s.messages.map((m) => (m.id === event.messageId ? { ...m, content: m.content + event.text } : m))
            }))
          }
          break
        case 'reload':
          if (event.sessionId === currentId) {
            const sent = (id: string) => api.sessions.open(id).then((d) => {
              if (get().currentId === id) set({ segments: d.segments })
            })
            void guard(() => sent(event.sessionId))
          }
          break
        case 'sessions':
          void guard(refresh)
          break
        case 'shortcut':
          if (event.action === 'record') void get().toggleRecord()
          if (event.action === 'send') void get().send()
          break
        case 'error':
          get().report(event.message)
          break
      }
    }
  }
})
