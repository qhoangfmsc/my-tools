import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import { api } from './api'

interface State {
  /** The take being played or loaded; null is silence. */
  id: string | null
  loading: boolean
  /** Current play position, seconds. */
  position: number
}

export const useTakePlayer = create<State>(() => ({ id: null, loading: false, position: 0 }))

const urls = new Map<string, string>()
let audio: HTMLAudioElement | null = null

/** A temporary link to the recording file (loaded once then remembered), used for listening back and mixing with the music. */
export async function takeUrl(id: string) {
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(new Blob([(await api.takes.read(id)) as BlobPart], { type: 'audio/wav' })))
  return urls.get(id)!
}

export function stopTake() {
  audio?.pause()
  audio = null
  useTakePlayer.setState({ id: null, loading: false, position: 0 })
}

/** Plays a take; clicking the one playing stops it. Only one take plays at a time. */
export async function toggleTake(id: string) {
  if (useTakePlayer.getState().id === id) return stopTake()
  stopTake()
  useTakePlayer.setState({ id, loading: true })
  try {
    const url = await takeUrl(id)
    if (useTakePlayer.getState().id !== id) return // another take was clicked while loading
    const media = new Audio(url)
    media.ontimeupdate = () => useTakePlayer.setState({ position: media.currentTime })
    media.onended = () => useTakePlayer.getState().id === id && stopTake()
    audio = media
    await media.play()
    useTakePlayer.setState({ loading: false })
  } catch (error) {
    if (useTakePlayer.getState().id === id) stopTake()
    reportError(error)
  }
}

/** When a take is deleted, drop its temporary link. */
export function forgetTake(id: string) {
  if (useTakePlayer.getState().id === id) stopTake()
  const url = urls.get(id)
  if (url) URL.revokeObjectURL(url)
  urls.delete(id)
}
