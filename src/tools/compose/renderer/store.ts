import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { Song, SongPatch, Take } from '../shared/types'
import { api } from './api'
import { startCapture, type Capture } from './capture'
import { forgetTake } from './takePlayer'

/** Một yêu cầu gợi ý vần đang mở: chữ tô đen và nơi đặt bảng (toạ độ màn hình). */
export interface SuggestRequest {
  selection: string
  anchor: { x: number; y: number; above: boolean }
}

/** Một lần tra vần được giữ lại để dùng lại và nhìn khi sáng tác. */
export interface RhymeNote {
  selection: string
  van: string[]
  words: string[]
}

const RHYME_LIMIT = 40
const PICKED_LIMIT = 300
/** Vần đã tra và vần đã đánh dấu là của riêng từng bài: lưu theo id bài, nhớ giữa các lần mở app. */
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
  /** Bài đang mở; null là đang ở danh sách. */
  songId: string | null
  query: string
  /** Việc đang chạy, theo khóa, để khóa nút và hiện vòng xoay. */
  pending: Record<string, boolean>
  recording: Recording | null
  /** Độ to của micro 0..1 khi đang ghi. */
  level: number
  /** Phát nhạc nền (file) trong lúc ghi. */
  backing: boolean
  suggest: SuggestRequest | null
  openSuggest(request: SuggestRequest): void
  closeSuggest(): void
  /** Đếm nhịp 3-2-1 trước khi ghi; lặp lại câu đang tập; nghe nhạc kèm giọng đã thu. */
  countIn: boolean
  loop: boolean
  vocals: boolean
  /** Danh sách bài đang mở (khung lớn). Nhớ lựa chọn cho lần sau. */
  listOpen: boolean
  toggleList(): void
  /** Các lần tra vần gần đây (mới nhất trước), lưu lại giữa các lần mở app. */
  rhymes: RhymeNote[]
  /** Từ vần người dùng đã đánh dấu là hay, dùng lại được; nhớ giữa các lần mở app. */
  picked: string[]
  togglePicked(word: string): void
  noteRhyme(note: RhymeNote): void
  forgetRhyme(selection: string): void
  clearRhymes(): void

  init(): Promise<void>
  select(id: string | null): void
  set(patch: Partial<Pick<State, 'query' | 'backing' | 'countIn' | 'loop' | 'vocals'>>): void
  create(): Promise<void>
  /** Lưu thay đổi của bài; trả false nếu lỗi (đã báo). Không khóa nút vì là tự lưu. */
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

// Bản ghi đang chạy nằm ngoài giao diện: rời khỏi tool hay đổi bài thì vẫn ghi tiếp.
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
  /** Bài vừa sửa thường nhảy lên đầu danh sách (mới sửa nhất trước). */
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
      // Bài đã bị xóa (ví dụ từ danh sách) thì không còn gì để lưu.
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
      if (!(await api.mic.allow())) throw new Error('Micro bị từ chối quyền. Mở System Settings → Privacy & Security → Microphone.')
      await api.mic.recording(true)
      try {
        capture = await startCapture((level) => set({ level }), () => void get().stopRecording())
      } catch (error) {
        void api.mic.recording(false)
        throw new Error(`Không dùng được micro: ${(error as Error).message}`)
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

// Đổi bài thì nạp vần của bài đó.
useCompose.subscribe((state, prev) => {
  if (state.songId !== prev.songId) useCompose.setState({ rhymes: loadRhymes(state.songId), picked: loadPicked(state.songId) })
})
