import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import { DEFAULT_SETTINGS, type Answer, type AnswerExtra, type AssistantEvent, type Chat, type Command, type Draft, type Message, type Permission, type Retry, type Settings } from '../shared/types'
import { api } from './api'

const EMPTY_DRAFT: Draft = { text: '', pictures: [], files: [] }

interface Store {
  chats: Chat[]
  /** The chat open in both the side panel and the app screen; null shows a fresh start. */
  chatId: string | null
  messages: Record<string, Message[]>
  permissions: Permission[]
  busy: string[]
  /** Failed replies waiting to run again by themselves. */
  retries: Retry[]
  settings: Settings
  /** Unsent text per chat (`''` is the fresh start). */
  drafts: Record<string, Draft>
  /** Messages typed while Claude was still answering, per chat; sent one by one as each reply finishes. */
  queue: Record<string, Draft[]>
  /** Slash commands for plain chats (`chat`) and code mode (`code`), loaded when first needed. */
  commands: Partial<Record<'chat' | 'code', Command[]>>
  /** The side panel shows the chat history instead of the conversation. */
  history: boolean
  /** Focus for the next new chat (a fresh start has no chat yet), see `Chat.focus`. */
  newFocus: string
  /** Our World's source folder, or null when it is not on this machine (then code mode is unavailable). */
  project: string | null
  /** Claude Desktop is installed on this machine. */
  desktop: boolean
  /** Remote Control is being turned on or off for this chat. */
  switching: string | null
  /** Remote Control waits for the user to trust this folder (chat id and folder). */
  trustAsk: { chatId: string; folder: string } | null
  init(): Promise<void>
  open(chatId: string | null): Promise<void>
  setHistory(history: boolean): void
  setDraft(patch: Partial<Draft>): void
  send(): Promise<void>
  stop(): Promise<void>
  /** Asks for a chat's failed reply to run again once it can (again: now), or takes that back. */
  armRetry(chatId: string): Promise<void>
  cancelRetry(chatId: string): Promise<void>
  answer(id: string, answer: Answer, extra?: AnswerExtra): Promise<void>
  /** Takes a queued message back out (index in this chat's queue). */
  unqueue(index: number): void
  loadCommands(): Promise<void>
  rename(id: string, title: string): Promise<void>
  pin(id: string, pinned: boolean): Promise<void>
  setModel(model: string): Promise<void>
  setFocus(focus: string): Promise<void>
  setRemote(on: boolean): Promise<void>
  /** Trusts the folder `trustAsk` names, then turns Remote Control on; null just closes the question. */
  answerTrust(trust: boolean): Promise<void>
  remove(id: string): Promise<void>
  updateSettings(patch: Partial<Settings>): Promise<void>
  pickFolder(): Promise<void>
  handle(event: AssistantEvent): void
}

const replace = (chats: Chat[], chat: Chat) => chats.map((c) => (c.id === chat.id ? chat : c))

export const draftOf = (s: Pick<Store, 'drafts' | 'chatId'>) => s.drafts[s.chatId ?? ''] ?? EMPTY_DRAFT

/** Queued messages go back into the box (stopped or failed reply), so nothing typed is lost. */
function restoreQueue(chatId: string) {
  const { queue, drafts } = useAssistant.getState()
  const waiting = queue[chatId] ?? []
  if (!waiting.length) return
  const current = drafts[chatId] ?? EMPTY_DRAFT
  const all = [...waiting, current]
  const merged: Draft = {
    text: all.map((d) => d.text.trim()).filter(Boolean).join('\n\n'),
    pictures: all.flatMap((d) => d.pictures).slice(0, 10),
    files: [...new Set(all.flatMap((d) => d.files))].slice(0, 20)
  }
  useAssistant.setState((s) => ({ queue: { ...s.queue, [chatId]: [] }, drafts: { ...s.drafts, [chatId]: merged } }))
}

/** A reply finished: the next queued message goes out if it ended well, otherwise the queue returns to the box. */
function sendQueued(chatId: string) {
  const { queue, messages } = useAssistant.getState()
  const [next, ...rest] = queue[chatId] ?? []
  if (!next) return
  if (messages[chatId]?.at(-1)?.status !== 'done') return restoreQueue(chatId)
  useAssistant.setState((s) => ({ queue: { ...s.queue, [chatId]: rest } }))
  api.send(chatId, next).catch((error: unknown) => {
    useAssistant.setState((s) => ({ queue: { ...s.queue, [chatId]: [next, ...(s.queue[chatId] ?? [])] } }))
    restoreQueue(chatId)
    reportError(error)
  })
}

export const useAssistant = create<Store>((set, get) => ({
  chats: [],
  chatId: null,
  messages: {},
  permissions: [],
  busy: [],
  retries: [],
  settings: DEFAULT_SETTINGS,
  drafts: {},
  queue: {},
  commands: {},
  history: false,
  newFocus: '',
  project: null,
  desktop: false,
  switching: null,
  trustAsk: null,

  async init() {
    api.onEvent((event) => get().handle(event))
    const [chats, settings, pending, project, desktop, retries] = await Promise.all([api.chats.list(), api.settings.get(), api.pending(), api.project(), api.desktop.installed(), api.retries.list()])
    set({ chats, settings, permissions: pending.permissions, busy: pending.busy, project, desktop, retries })
  },

  async open(chatId) {
    set({ chatId, history: false })
    if (!chatId || get().messages[chatId]) return
    try {
      const list = await api.chats.messages(chatId)
      set((s) => ({ messages: { ...s.messages, [chatId]: list } }))
    } catch (error) {
      reportError(error)
    }
  },

  setHistory: (history) => set({ history }),

  setDraft(patch) {
    const key = get().chatId ?? ''
    set((s) => ({ drafts: { ...s.drafts, [key]: { ...draftOf(s), ...patch } } }))
  },

  async send() {
    const draft = draftOf(get())
    if (!draft.text.trim() && !draft.pictures.length && !draft.files.length) return
    let chatId = get().chatId
    // `/clear` starts over as in the terminal: a fresh chat with the same focus; the old one stays in the history.
    if (draft.text.trim() === '/clear') {
      const focus = get().chats.find((c) => c.id === chatId)?.focus ?? get().newFocus
      set((s) => ({ drafts: { ...s.drafts, [chatId ?? '']: EMPTY_DRAFT }, chatId: null, newFocus: focus }))
      return
    }
    // Claude is still answering: the message waits its turn, as typing ahead in the terminal does.
    if (chatId && get().busy.includes(chatId)) {
      const id = chatId
      set((s) => ({ drafts: { ...s.drafts, [id]: EMPTY_DRAFT }, queue: { ...s.queue, [id]: [...(s.queue[id] ?? []), draft] } }))
      return
    }
    try {
      // The first message of a fresh start creates the chat.
      if (!chatId) {
        const chat = await api.chats.create(get().newFocus)
        chatId = chat.id
        set((s) => ({ chats: [chat, ...s.chats], chatId: chat.id, messages: { ...s.messages, [chat.id]: [] }, drafts: { ...s.drafts, '': EMPTY_DRAFT } }))
      }
      const id = chatId
      set((s) => ({ drafts: { ...s.drafts, [id]: EMPTY_DRAFT } }))
      await api.send(id, draft)
    } catch (error) {
      // Gives the text back so nothing typed is lost.
      const id = chatId ?? ''
      set((s) => ({ drafts: { ...s.drafts, [id]: draft } }))
      reportError(error)
    }
  },

  async stop() {
    const chatId = get().chatId
    if (!chatId) return
    restoreQueue(chatId)
    await api.stop(chatId).catch(reportError)
  },

  armRetry: (chatId) => api.retries.arm(chatId).catch(reportError),
  cancelRetry: (chatId) => api.retries.cancel(chatId).catch(reportError),

  answer: (id, answer, extra) => api.answer(id, answer, extra).catch(reportError),

  unqueue(index) {
    const chatId = get().chatId
    if (chatId) set((s) => ({ queue: { ...s.queue, [chatId]: (s.queue[chatId] ?? []).filter((_, i) => i !== index) } }))
  },

  async loadCommands() {
    const focus = get().chats.find((c) => c.id === get().chatId)?.focus ?? get().newFocus
    const kind = focus ? 'code' : 'chat'
    if (get().commands[kind]) return
    set((s) => ({ commands: { ...s.commands, [kind]: [] } }))
    const list = await api.commands(focus).catch(() => [])
    set((s) => ({ commands: { ...s.commands, [kind]: list } }))
  },

  async rename(id, title) {
    try {
      const chat = await api.chats.rename(id, title)
      set((s) => ({ chats: replace(s.chats, chat) }))
    } catch (error) {
      reportError(error)
    }
  },

  async pin(id, pinned) {
    try {
      const chat = await api.chats.pin(id, pinned)
      set((s) => ({ chats: replace(s.chats, chat) }))
    } catch (error) {
      reportError(error)
    }
  },

  async setModel(model) {
    const chatId = get().chatId
    try {
      // A fresh start has no chat yet: the choice becomes the default for new chats.
      if (!chatId) return await get().updateSettings({ model: model as Settings['model'] })
      const chat = await api.chats.setModel(chatId, model)
      set((s) => ({ chats: replace(s.chats, chat) }))
    } catch (error) {
      reportError(error)
    }
  },

  async setFocus(focus) {
    const chatId = get().chatId
    if (!chatId) return set({ newFocus: focus })
    try {
      const chat = await api.chats.setFocus(chatId, focus)
      set((s) => ({ chats: replace(s.chats, chat) }))
    } catch (error) {
      reportError(error)
    }
  },

  async setRemote(on) {
    const chatId = get().chatId
    if (!chatId || get().switching) return
    set({ switching: chatId, trustAsk: null })
    try {
      if (on) {
        const { folder, trusted } = await api.chats.trust(chatId)
        if (!trusted) return set({ trustAsk: { chatId, folder } })
      }
      const chat = await api.chats.remote(chatId, on)
      set((s) => ({ chats: replace(s.chats, chat) }))
    } catch (error) {
      reportError(error)
    } finally {
      set({ switching: null })
    }
  },

  async answerTrust(trust) {
    const ask = get().trustAsk
    set({ trustAsk: null })
    if (!ask || !trust) return
    try {
      await api.chats.trustFolder(ask.chatId)
    } catch (error) {
      return reportError(error)
    }
    if (get().chatId === ask.chatId) await get().setRemote(true)
  },

  async remove(id) {
    try {
      await api.chats.remove(id)
      set((s) => ({ chats: s.chats.filter((c) => c.id !== id), chatId: s.chatId === id ? null : s.chatId }))
    } catch (error) {
      reportError(error)
    }
  },

  async updateSettings(patch) {
    try {
      // Other tools, skills or MCP servers may change the commands on offer.
      set({ settings: await api.settings.update(patch), commands: {} })
    } catch (error) {
      reportError(error)
    }
  },

  async pickFolder() {
    try {
      const settings = await api.settings.pickFolder()
      if (settings) set({ settings })
    } catch (error) {
      reportError(error)
    }
  },

  handle(event) {
    if (event.type === 'message') {
      const { message } = event
      set((s) => {
        const list = s.messages[message.chatId]
        if (!list) return {}
        const at = list.findIndex((m) => m.id === message.id)
        return { messages: { ...s.messages, [message.chatId]: at < 0 ? [...list, message] : list.map((m, i) => (i === at ? message : m)) } }
      })
    } else if (event.type === 'chats') {
      void api.chats.list().then((chats) => set({ chats })).catch(reportError)
    } else if (event.type === 'retries') {
      set({ retries: event.retries })
    } else if (event.type === 'permission') {
      set((s) => ({ permissions: [...s.permissions, event.permission] }))
    } else if (event.type === 'permission-done') {
      set((s) => ({ permissions: s.permissions.filter((p) => p.id !== event.id) }))
    } else if (event.type === 'busy') {
      set((s) => ({ busy: event.busy ? [...new Set([...s.busy, event.chatId])] : s.busy.filter((id) => id !== event.chatId) }))
      if (!event.busy) sendQueued(event.chatId)
    }
  }
}))
