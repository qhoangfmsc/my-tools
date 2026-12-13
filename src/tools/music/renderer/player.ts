/**
 * The player itself. It lives outside React on one audio element, so music keeps playing whatever screen is showing; the
 * system's media keys and Now Playing control drive it too.
 */
import { create } from 'zustand'
import { errorText, reportError } from '../../../core/renderer/store'
import { neighbour, playOrder } from '../shared/queue'
import { DEFAULT_PREFS, type Prefs, type Repeat, type Track } from '../shared/types'
import { api } from './api'

/** Going back this far into a song restarts it instead of stepping to the one before. */
const RESTART_AFTER_S = 3
const SAVE_AFTER_MS = 500
const MIME: Record<string, string> = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', flac: 'audio/flac', ogg: 'audio/ogg', opus: 'audio/ogg' }

interface Player extends Omit<Prefs, 'lastId'> {
  current: Track | null
  /** The list being played, and the order its songs come in. */
  queue: Track[]
  order: string[]
  playing: boolean
  loading: boolean
  time: number
  length: number
  error: string
  restore(prefs: Prefs, library: Track[]): void
  /** Plays `track` as part of `list`; a web page opens in the browser instead. */
  play(track: Track, list: Track[]): void
  toggle(): void
  next(): void
  previous(): void
  seek(seconds: number): void
  setVolume(volume: number): void
  cycleRepeat(): void
  toggleShuffle(): void
  /** A song was renamed or deleted. */
  refresh(track: Track): void
  forget(id: string): void
  /** Told when a song's length is first known. */
  onLength: (id: string, seconds: number) => void
}

const audio = new Audio()
let address = ''
let attempt = 0
let saving: ReturnType<typeof setTimeout> | undefined

const playable = (tracks: Track[]) => tracks.filter((t) => t.kind !== 'page')

export const usePlayer = create<Player>((set, get) => {
  const save = () => {
    clearTimeout(saving)
    saving = setTimeout(() => {
      const { volume, repeat, shuffle, current } = get()
      api.prefs.update({ volume, repeat, shuffle, lastId: current?.id ?? '' }).catch(reportError)
    }, SAVE_AFTER_MS)
  }

  const fail = (error: string) => set({ error, loading: false, playing: false })

  async function start(track: Track) {
    const mine = ++attempt
    audio.pause()
    set({ current: track, loading: true, error: '', time: 0, length: track.duration })
    save()
    try {
      let source = track.source
      const held = track.kind === 'file' || track.kind === 'shared'
      if (held) {
        const bytes = await api.tracks.data(track.id)
        if (mine !== attempt) return
        // A shared song has no file name here; the player then reads the type from the content.
        source = URL.createObjectURL(new Blob([bytes as BlobPart], { type: MIME[track.source.split('.').pop() ?? ''] }))
      }
      if (address) URL.revokeObjectURL(address)
      address = held ? source : ''
      audio.src = source
      audio.volume = get().volume
      await audio.play()
      if (mine !== attempt) return
      set({ loading: false })
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.artist })
    } catch (error) {
      // A newer song was chosen while this one was still loading.
      if (mine === attempt) fail((error as Error).name === 'NotSupportedError' ? 'Không phát được bài này, hãy thử lại hoặc chọn bài khác' : errorText(error))
    }
  }

  const go = (id: string | null) => {
    const track = get().queue.find((t) => t.id === id)
    if (track) void start(track)
  }

  const replay = () => {
    audio.currentTime = 0
    void audio.play()
  }

  audio.addEventListener('play', () => set({ playing: true }))
  audio.addEventListener('pause', () => set({ playing: false }))
  audio.addEventListener('timeupdate', () => set({ time: audio.currentTime }))
  audio.addEventListener('durationchange', () => {
    const { current } = get()
    if (!current || !Number.isFinite(audio.duration)) return
    set({ length: audio.duration })
    if (!current.duration) get().onLength(current.id, Math.round(audio.duration))
  })
  audio.addEventListener('ended', () => {
    const { repeat, order, current } = get()
    if (repeat === 'one') return replay()
    const id = current && neighbour(order, current.id, 1, repeat === 'all')
    if (id && id !== current.id) go(id)
    else if (id) replay()
  })

  if ('mediaSession' in navigator) {
    const session = navigator.mediaSession
    session.setActionHandler('play', () => get().toggle())
    session.setActionHandler('pause', () => get().toggle())
    session.setActionHandler('nexttrack', () => get().next())
    session.setActionHandler('previoustrack', () => get().previous())
    session.setActionHandler('seekto', (details) => get().seek(details.seekTime ?? 0))
  }

  return {
    volume: DEFAULT_PREFS.volume,
    repeat: DEFAULT_PREFS.repeat,
    shuffle: DEFAULT_PREFS.shuffle,
    current: null,
    queue: [],
    order: [],
    playing: false,
    loading: false,
    time: 0,
    length: 0,
    error: '',
    onLength: () => {},

    restore({ volume, repeat, shuffle, lastId }, library) {
      const list = playable(library)
      const current = list.find((t) => t.id === lastId) ?? null
      set({ volume, repeat, shuffle, current, queue: list, length: current?.duration ?? 0, order: playOrder(list.map((t) => t.id), lastId, shuffle) })
    },

    play(track, list) {
      if (track.kind === 'page') return void window.open(track.source, '_blank')
      const queue = playable(list)
      set({ queue, order: playOrder(queue.map((t) => t.id), track.id, get().shuffle) })
      void start(track)
    },

    toggle() {
      const { current, loading, queue } = get()
      if (loading) return
      if (!current) {
        const first = queue.find((t) => t.id === get().order[0])
        if (first) void start(first)
      } else if (!audio.src || get().error) void start(current)
      else if (audio.paused) void audio.play()
      else audio.pause()
    },

    next() {
      const { order, current } = get()
      go(neighbour(order, current?.id ?? '', 1, true))
    },

    previous() {
      const { order, current } = get()
      if (audio.currentTime > RESTART_AFTER_S) return void (audio.currentTime = 0)
      go(neighbour(order, current?.id ?? '', -1, true))
    },

    seek(seconds) {
      if (audio.src) audio.currentTime = seconds
      set({ time: seconds })
    },

    setVolume(volume) {
      audio.volume = volume
      set({ volume })
      save()
    },

    cycleRepeat() {
      const after: Record<Repeat, Repeat> = { off: 'all', all: 'one', one: 'off' }
      set({ repeat: after[get().repeat] })
      save()
    },

    toggleShuffle() {
      const { shuffle, queue, current } = get()
      set({ shuffle: !shuffle, order: playOrder(queue.map((t) => t.id), current?.id ?? '', !shuffle) })
      save()
    },

    refresh(track) {
      set((s) => ({ queue: s.queue.map((t) => (t.id === track.id ? track : t)), current: s.current?.id === track.id ? track : s.current }))
    },

    forget(id) {
      set((s) => ({ queue: s.queue.filter((t) => t.id !== id), order: s.order.filter((other) => other !== id) }))
      if (get().current?.id !== id) return
      attempt++
      audio.pause()
      audio.removeAttribute('src')
      set({ current: null, time: 0, length: 0, error: '', loading: false })
      save()
    }
  }
})

// An element with no source also reports errors; only a song that was really loading counts.
audio.addEventListener('error', () => {
  if (audio.getAttribute('src')) usePlayer.setState({ error: 'Không phát được bài này, hãy thử lại hoặc chọn bài khác', loading: false, playing: false })
})
