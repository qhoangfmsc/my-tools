/** Searching songs online and saving links. Everything read from outside is only ever shown as text. */
import { z } from 'zod'
import { AUDIUS, audiusStream, isAudioName, isYoutube, namesFrom, webAddress } from '../shared/links'
import { LIMITS, type Found, type Track } from '../shared/types'
import { tracks } from './repositories'

const WAIT_MS = 10_000
const RESULTS = 30

const answer = z.object({
  data: z.array(z.object({
    id: z.string(),
    title: z.string(),
    duration: z.number().nullish(),
    is_streamable: z.boolean().nullish(),
    is_stream_gated: z.boolean().nullish(),
    is_delete: z.boolean().nullish(),
    user: z.object({ name: z.string() })
  }))
})

const clip = (text: string) => text.trim().slice(0, LIMITS.name)

export async function searchOnline(query: string, get: typeof fetch = fetch): Promise<Found[]> {
  const url = `${AUDIUS}/tracks/search?${new URLSearchParams({ query, app_name: 'music-player' })}`
  const response = await get(url, { signal: AbortSignal.timeout(WAIT_MS) }).catch((error: unknown) => {
    throw new Error('Không tìm được, hãy kiểm tra mạng rồi thử lại', { cause: error })
  })
  const parsed = answer.safeParse(response.ok ? await response.json().catch(() => null) : null)
  if (!parsed.success) throw new Error('Trang nhạc chưa trả được kết quả, hãy thử lại sau')
  return parsed.data.data
    .filter((t) => t.is_streamable !== false && !t.is_stream_gated && !t.is_delete)
    .slice(0, RESULTS)
    .map((t) => ({ id: t.id, title: clip(t.title), artist: clip(t.user.name), duration: Math.round(t.duration ?? 0) }))
}

export async function addFound({ id, title, artist, duration }: Found): Promise<Track> {
  const source = audiusStream(id)
  return (await tracks.bySource(source)) ?? tracks.add({ title, artist, duration, kind: 'stream', source, origin: 'Audius' })
}

/** An address that answers with audio plays in the app; anything else is a page to open in the browser. */
async function isAudio(url: URL, get: typeof fetch): Promise<boolean> {
  if (isAudioName(url.pathname)) return true
  if (isYoutube(url)) return false
  try {
    const response = await get(url, { method: 'HEAD', signal: AbortSignal.timeout(WAIT_MS) })
    return response.headers.get('content-type')?.startsWith('audio/') ?? false
  } catch {
    return false
  }
}

/** YouTube's public card for a video: its name and channel, nothing else is fetched. */
async function youtubeName(url: URL, get: typeof fetch) {
  try {
    const response = await get(`https://www.youtube.com/oembed?${new URLSearchParams({ url: url.href, format: 'json' })}`, { signal: AbortSignal.timeout(WAIT_MS) })
    const card = z.object({ title: z.string(), author_name: z.string() }).parse(await response.json())
    return { title: clip(card.title), artist: clip(card.author_name) }
  } catch {
    return null
  }
}

export async function addLink(text: string, title: string, get: typeof fetch = fetch): Promise<Track> {
  const url = webAddress(text)
  if (!url) throw new Error('Link chưa đúng, hãy dán link bắt đầu bằng https://')
  const saved = await tracks.bySource(url.href)
  if (saved) return saved
  const audio = await isAudio(url, get)
  const youtube = isYoutube(url)
  const last = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() ?? '')
  const names = (youtube ? await youtubeName(url, get) : null)
    ?? (audio ? namesFrom(last || url.hostname) : { title: clip(last || url.hostname), artist: '' })
  return tracks.add({
    ...names,
    ...(title.trim() && { title: clip(title) }),
    kind: audio ? 'stream' : 'page',
    source: url.href,
    origin: youtube ? 'YouTube' : url.hostname.replace(/^www\./, '')
  })
}
