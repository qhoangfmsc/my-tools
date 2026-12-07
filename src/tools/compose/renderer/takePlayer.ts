import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import { api } from './api'

interface State {
  /** Bản ghi đang phát hoặc đang nạp; null là im. */
  id: string | null
  loading: boolean
  /** Vị trí đang phát, giây. */
  position: number
}

export const useTakePlayer = create<State>(() => ({ id: null, loading: false, position: 0 }))

const urls = new Map<string, string>()
let audio: HTMLAudioElement | null = null

/** Link tạm tới file ghi âm (nạp một lần rồi nhớ), dùng cho nghe lại và trộn với nhạc. */
export async function takeUrl(id: string) {
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(new Blob([(await api.takes.read(id)) as BlobPart], { type: 'audio/wav' })))
  return urls.get(id)!
}

export function stopTake() {
  audio?.pause()
  audio = null
  useTakePlayer.setState({ id: null, loading: false, position: 0 })
}

/** Phát bản ghi; bấm lại bản đang phát thì dừng. Chỉ một bản phát tại một lúc. */
export async function toggleTake(id: string) {
  if (useTakePlayer.getState().id === id) return stopTake()
  stopTake()
  useTakePlayer.setState({ id, loading: true })
  try {
    const url = await takeUrl(id)
    if (useTakePlayer.getState().id !== id) return // đã bấm bản khác trong lúc nạp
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

/** Bản ghi đã xóa thì bỏ link tạm của nó. */
export function forgetTake(id: string) {
  if (useTakePlayer.getState().id === id) stopTake()
  const url = urls.get(id)
  if (url) URL.revokeObjectURL(url)
  urls.delete(id)
}
