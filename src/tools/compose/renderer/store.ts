import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { Song, SongPatch, Take } from '../shared/types'
import { api } from './api'
import { startCapture, type Capture } from './capture'
import { forgetTake } from './takePlayer'

/** An open rhyme-suggestion request: the highlighted text and where to place the panel (screen coordinates). */
interface SuggestRequest {
  selection: string
  anchor: { x: number; y: number; above: boolean }
}

/** One rhyme lookup kept for reuse and for looking at while composing. */
export interface RhymeNote {
  selection: string
  van: string[]
  words: string[]
}

const RHYME_LIMIT = 40
const PICKED_LIMIT = 300
/** Looked-up rhymes and marked rhymes belong to each song: stored by song id, remembered between app launches. */
const readBook = <T,>(key: string): Record<string, T[]> => {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '{}') as unknown
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, T[]>) : {}
  } catch {
    return {}
  }
}
const RHYME_KEY = 'compose.rhymes.bySong'
const PICKED_KEY = 'compose.picked.bySong'
const loadPicked = (id: string | null): string[] => {
  const list = id ? readBook<unknown>(PICKED_KEY)[id] : undefined
  return Array.isArray(list) ? list.filter((w): w is string => typeof w === 'string').slice(0, PICKED_LIMIT) : []
}
const loadRhymes = (id: string | null): RhymeNote[] => {
  const list = id ? readBook<unknown>(RHYME_KEY)[id] : undefined
  return Array.isArray(list) ? list.filter((n): n is RhymeNote => !!n && typeof (n as RhymeNote).selection === 'string' && Array.isArray((n as RhymeNote).van) && Array.isArray((n as RhymeNote).words)).slice(0, RHYME_LIMIT) : []
}
const saveBook = (key: string, id: string, list: unknown[]) => {
  const book = readBook<unknown>(key)
  if (list.length) book[id] = list
  else delete book[id]
  localStorage.setItem(key, JSON.stringify(book))
}
const dropBook = (id: string) => {
  for (const key of [RHYME_KEY, PICKED_KEY]) saveBook(key, id, [])
}

interface Recording {
  songId: string
  label: string
  startedAt: number
}

interface State {
  songs: Song[]
  takes: Take[]
  /** The song currently open; null means on the list. */
  songId: string | null
  query: string
  /** Work in progress, by key, to lock buttons and show a spinner. */
  pending: Record<string, boolean>
  recording: Recording | null
  /** Microphone loudness 0..1 while recording. */
  level: number
  /** Plays the background music (file) while recording. */
  backing: boolean
  suggest: SuggestRequest | null
  openSuggest(request: SuggestRequest): void
  closeSuggest(): void
  /** Count-in 3-2-1 before recording; loop the line being practised; listen to the music with the recorded voices. */
  countIn: boolean
  loop: boolean
  vocals: boolean
  /** The song list is open (large frame). Remembers the choice for next time. */
  listOpen: boolean
  toggleList(): void
  /** Recent rhyme lookups (newest first), kept between app launches. */
  rhymes: RhymeNote[]
  /** Rhyme words the user marked as good, reusable; remembered between app launches. */
  picked: string[]
  togglePicked(word: string): void
  noteRhyme(note: RhymeNote): void
  forgetRhyme(selection: string): void
  clearRhymes(): void

  init(): Promise<void>
  select(id: string | null): void
  set(patch: Partial<Pick<State, 'query' | 'backing' | 'countIn' | 'loop' | 'vocals'>>): void
  create(): Promise<void>
  /** Saves changes to the song; returns false on error (already reported). Does not lock the button because it is autosave. */
  save(id: string, patch: SongPatch): Promise<boolean>
  remove(id: string): Promise<void>
  setYoutube(id: string, url: string): Promise<boolean>
  pickFile(id: string): Promise<void>
  clearMedia(id: string): Promise<void>
  startRecording(songId: string, label: string): Promise<void>
  stopRecording(): Promise<void>
  cancelRecording(): void
  renameTake(id: string, label: string): Promise<void>
  setBest(id: string, best: boolean): Promise<void>
  deleteTake(id: string): Promise<void>
}

// A recording in progress lives outside the UI: leaving the tool or changing songs still keeps recording.
let capture: Capture | null = null

export const useCompose = create<State>((set, get) => {
  const run = async (key: string, work: () => Promise<void>) => {
    if (get().pending[key]) return false
    set((s) => ({ pending: { ...s.pending, [key]: true } }))
    try {
      await work()
      return true
    } catch (error) {
      reportError(error)
      return false
    } finally {
      set((s) => ({ pending: { ...s.pending, [key]: false } }))
    }
  }
  /** A song just edited usually jumps to the top of the list (most recently edited first). */
  const keepRhymes = (rhymes: RhymeNote[]) => {
    const id = get().songId
    if (!id) return
    const kept = rhymes.slice(0, RHYME_LIMIT)
    saveBook(RHYME_KEY, id, kept)
    set({ rhymes: kept })
  }
  const replace = (song: Song) => set((s) => ({ songs: [song, ...s.songs.filter((x) => x.id !== song.id)] }))

  return {
    songs: [], takes: [], songId: null, query: '', pending: {}, recording: null, level: 0, backing: false, countIn: false, loop: false, vocals: false, suggest: null,
    openSuggest: (suggest) => set({ suggest }),
    closeSuggest: () => set({ suggest: null }),
    rhymes: [],
    picked: [],
    togglePicked(word) {
      const id = get().songId
      if (!id) return
      const has = get().picked.includes(word)
      const picked = (has ? get().picked.filter((w) => w !== word) : [word, ...get().picked]).slice(0, PICKED_LIMIT)
      saveBook(PICKED_KEY, id, picked)
      set({ picked })
    },
    noteRhyme: (note) => keepRhymes([note, ...get().rhymes.filter((n) => n.selection.toLowerCase() !== note.selection.toLowerCase())]),
    forgetRhyme: (selection) => keepRhymes(get().rhymes.filter((n) => n.selection !== selection)),
    clearRhymes: () => keepRhymes([]),
    listOpen: localStorage.getItem('compose.listOpen') !== '0',
    toggleList() {
      const listOpen = !get().listOpen
      localStorage.setItem('compose.listOpen', listOpen ? '1' : '0')
      set({ listOpen })
    },


    async init() {
      const [songs, takes] = await Promise.all([api.songs.list(), api.takes.list()])
      set({ songs, takes })
    },
    select: (id) => set({ songId: id }),
    set: (patch) => set(patch),
    create: async () => void (await run('create', async () => {
      const song = await api.songs.create()
      set((s) => ({ songs: [song, ...s.songs], songId: song.id, query: '' }))
    })),
    async save(id, patch) {
      // A song that was deleted (e.g. from the list) has nothing left to save.
      if (!get().songs.some((x) => x.id === id)) return true
      try {
        replace(await api.songs.update(id, patch))
        return true
      } catch (error) {
        reportError(error)
        return false
      }
    },
    remove: async (id) => void (await run(`song:${id}`, async () => {
      if (get().recording?.songId === id) get().cancelRecording()
      const gone = get().takes.filter((t) => t.songId === id)
      await api.songs.delete(id)
      dropBook(id)
      gone.forEach((t) => forgetTake(t.id))
      set((s) => ({ songs: s.songs.filter((x) => x.id !== id), takes: s.takes.filter((t) => t.songId !== id), songId: s.songId === id ? null : s.songId }))
    })),

    setYoutube: (id, url) => run(`media:${id}`, async () => replace(await api.songs.setYoutube(id, url))),
    pickFile: async (id) => void (await run(`media:${id}`, async () => {
      const song = await api.songs.pickFile(id)
      if (song) replace(song)
    })),
    clearMedia: async (id) => void (await run(`media:${id}`, async () => replace(await api.songs.clearMedia(id)))),

    startRecording: async (songId, label) => void (await run('record', async () => {
      if (get().recording) return
      await api.mic.recording(true)
      try {
        capture = await startCapture((level) => set({ level }), () => void get().stopRecording())
      } catch (error) {
        void api.mic.recording(false)
        throw new Error(`Không dùng được micro: ${(error as Error).message}`, { cause: error })
      }
      set({ recording: { songId, label, startedAt: Date.now() } })
    })),
    stopRecording: async () => void (await run('stop', async () => {
      const current = get().recording
      if (!current || !capture) return
      const done = capture
      capture = null
      set({ recording: null })
      try {
        const { wav, seconds } = done.stop()
        if (seconds < 0.5) throw new Error('Đoạn ghi quá ngắn nên không lưu')
        const take = await api.takes.add(current.songId, current.label, seconds, wav)
        set((s) => ({ takes: [take, ...s.takes] }))
      } finally {
        void api.mic.recording(false)
      }
    })),
    cancelRecording() {
      capture?.cancel()
      capture = null
      set({ recording: null })
      void api.mic.recording(false)
    },
    renameTake: async (id, label) => void (await run(`take:${id}`, async () => {
      const take = await api.takes.rename(id, label)
      set((s) => ({ takes: s.takes.map((t) => (t.id === id ? take : t)) }))
    })),
    setBest: async (id, best) => void (await run(`take:${id}`, async () => {
      const changed = await api.takes.setBest(id, best)
      set((s) => ({ takes: s.takes.map((t) => changed.find((c) => c.id === t.id) ?? t) }))
    })),
    deleteTake: async (id) => void (await run(`take:${id}`, async () => {
      await api.takes.delete(id)
      forgetTake(id)
      set((s) => ({ takes: s.takes.filter((t) => t.id !== id) }))
    }))
  }
})

// When the song changes, load that song's rhymes.
useCompose.subscribe((state, prev) => {
  if (state.songId !== prev.songId) useCompose.setState({ rhymes: loadRhymes(state.songId), picked: loadPicked(state.songId) })
})
