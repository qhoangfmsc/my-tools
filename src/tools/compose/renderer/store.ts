import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import type { Song, SongPatch, Take } from '../shared/types'
import { api } from './api'
import { startCapture, type Capture } from './capture'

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

  init(): Promise<void>
  select(id: string | null): void
  set(patch: Partial<Pick<State, 'query' | 'backing'>>): void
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
  const replace = (song: Song) => set((s) => ({ songs: [song, ...s.songs.filter((x) => x.id !== song.id)] }))

  return {
    songs: [], takes: [], songId: null, query: '', pending: {}, recording: null, level: 0, backing: false,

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
      await api.songs.delete(id)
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
    deleteTake: async (id) => void (await run(`take:${id}`, async () => {
      await api.takes.delete(id)
      set((s) => ({ takes: s.takes.filter((t) => t.id !== id) }))
    }))
  }
})
