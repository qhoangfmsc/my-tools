/** What can be read from a file name or an address, without opening it. */
import { AUDIO_TYPES, LIMITS } from './types'

/** Free, full-length, no account: the one place songs are searched. The app name sent to it says nothing about the user. */
export const AUDIUS = 'https://api.audius.co/v1'
export const audiusStream = (id: string) => `${AUDIUS}/tracks/${encodeURIComponent(id)}/stream?app_name=music-player`

const extension = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? ''
export const isAudioName = (name: string) => (AUDIO_TYPES as readonly string[]).includes(extension(name))

/** "Artist - Title.mp3" gives both; anything else is a title. */
export function namesFrom(fileName: string): { title: string; artist: string } {
  const name = fileName.replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ').trim()
  const dash = name.indexOf(' - ')
  const [artist, title] = dash > 0 ? [name.slice(0, dash), name.slice(dash + 3)] : ['', name]
  return { title: title.trim().slice(0, LIMITS.name) || 'Bài không tên', artist: artist.trim().slice(0, LIMITS.name) }
}

export const isYoutube = (url: URL) => /(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname)

/** The pasted text as an https address, or null. */
export function webAddress(text: string): URL | null {
  try {
    const url = new URL(text.trim())
    return url.protocol === 'https:' && url.href.length <= LIMITS.url ? url : null
  } catch {
    return null
  }
}
