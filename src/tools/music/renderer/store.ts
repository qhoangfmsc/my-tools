import { create } from 'zustand'
import { errorText, reportError } from '../../../core/renderer/store'
import type { HiddenSource } from '../../../core/shared/sounds'
import type { Found, Playlist, Track } from '../shared/types'
import { api } from './api'
import { usePlayer } from './player'

export type Tab = 'songs' | 'playlists' | 'online'
/** The popup on screen: adding a link, choosing playlists for a song, renaming a song. */
type Dialog = { name: 'link' } | { name: 'playlists'; track: Track } | { name: 'edit'; track: Track } | null

interface Store {
  tracks: Track[]
  /** Mini apps whose music is not showing right now. */
  hidden: HiddenSource[]
  playlists: Playlist[]
  tab: Tab
  /** The playlist opened in the Playlist tab. */
  openId: string | null
  dialog: Dialog
  query: string
  found: Found[] | null
  busy: boolean
  init(): Promise<void>
  /** Brings in what was added or removed elsewhere in the app since last time. */
  reload(): Promise<void>
  set(patch: Partial<Pick<Store, 'tab' | 'openId' | 'dialog' | 'query'>>): void
  importFiles(): Promise<void>
  /** True when saved. */
  addLink(url: string, title: string): Promise<boolean>
  search(): Promise<void>
  addFound(found: Found): Promise<void>
  edit(id: string, patch: { title: string; artist: string }): Promise<boolean>
  remove(id: string): Promise<void>
  createPlaylist(name: string): Promise<Playlist | null>
  deletePlaylist(id: string): Promise<void>
  /** Puts a song into a playlist, or takes it out. */
  setInPlaylist(playlistId: string, trackId: string, inside: boolean): Promise<void>
}

export const useMusic = create<Store>((set, get) => {
  /** Runs a change and reports what went wrong; false then. */
  const run = async (work: () => Promise<void>) => {
    try {
      await work()
      return true
    } catch (error) {
      reportError(errorText(error))
      return false
    }
  }
  const added = (tracks: Track[]) => set((s) => ({ tracks: [...tracks.filter((t) => !s.tracks.some((o) => o.id === t.id)), ...s.tracks] }))
  const replace = (track: Track) => {
    set((s) => ({ tracks: s.tracks.map((t) => (t.id === track.id ? track : t)) }))
    usePlayer.getState().refresh(track)
  }

  return {
    tracks: [],
    hidden: [],
    playlists: [],
    tab: 'songs',
    openId: null,
    dialog: null,
    query: '',
    found: null,
    busy: false,

    async init() {
      const [library, playlists, prefs] = await Promise.all([api.tracks.list(), api.playlists.list(), api.prefs.get()])
      set({ ...library, playlists })
      usePlayer.getState().restore(prefs, library.tracks)
      usePlayer.setState({ onLength: (id, duration) => void run(async () => replace(await api.tracks.update(id, { duration }))) })
    },

    set: (patch) => set(patch),

    reload: async () => void (await run(async () => {
      const [library, playlists] = await Promise.all([api.tracks.list(), api.playlists.list()])
      set({ ...library, playlists })
    })),

    importFiles: async () => void (await run(async () => {
      const { added: songs, errors } = await api.tracks.import()
      added(songs)
      errors.forEach(reportError)
    })),

    addLink: (url, title) => run(async () => added([await api.tracks.addLink(url, title)])),

    async search() {
      const query = get().query.trim()
      if (!query || get().busy) return
      set({ busy: true })
      await run(async () => set({ found: await api.search(query) }))
      set({ busy: false })
    },

    addFound: async (found) => void (await run(async () => added([await api.tracks.addFound(found)]))),

    edit: (id, patch) => run(async () => replace(await api.tracks.update(id, patch))),

    remove: async (id) => void (await run(async () => {
      await api.tracks.delete(id)
      set((s) => ({ tracks: s.tracks.filter((t) => t.id !== id), playlists: s.playlists.map((p) => ({ ...p, trackIds: p.trackIds.filter((other) => other !== id) })) }))
      usePlayer.getState().forget(id)
    })),

    async createPlaylist(name) {
      let made: Playlist | null = null
      await run(async () => {
        const playlist = await api.playlists.create(name)
        made = playlist
        set((s) => ({ playlists: [...s.playlists, playlist] }))
      })
      return made
    },

    deletePlaylist: async (id) => void (await run(async () => {
      await api.playlists.delete(id)
      set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id), openId: s.openId === id ? null : s.openId }))
    })),

    setInPlaylist: async (playlistId, trackId, inside) => void (await run(async () => {
      const playlist = await (inside ? api.playlists.add(playlistId, trackId) : api.playlists.remove(playlistId, trackId))
      set((s) => ({ playlists: s.playlists.map((p) => (p.id === playlist.id ? playlist : p)) }))
    }))
  }
})

/** The songs of a playlist, in its order. */
export const songsOf = (playlist: Playlist, tracks: Track[]) => playlist.trackIds.flatMap((id) => tracks.find((t) => t.id === id) ?? [])
