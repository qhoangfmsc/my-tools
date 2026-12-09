const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'youtu.be'])
const ID = /^[\w-]{11}$/

/** Gets the video id from a YouTube link (watch, youtu.be, shorts, embed, live); returns null if it is not a YouTube link. */
export function youtubeId(input: string): string | null {
  const text = input.trim()
  if (!text) return null
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  if (!HOSTS.has(url.hostname.toLowerCase())) return null
  const [first, second] = url.pathname.split('/').filter(Boolean)
  const found = url.hostname.toLowerCase() === 'youtu.be' ? first : first === 'watch' ? url.searchParams.get('v') : ['embed', 'shorts', 'live', 'v'].includes(first ?? '') ? second : url.searchParams.get('v')
  return found && ID.test(found) ? found : null
}

export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`
export const youtubeWatch = (id: string) => `https://www.youtube.com/watch?v=${id}`
