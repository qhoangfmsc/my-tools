import { formatStamp } from '../../../core/shared/text'
import { stripChords } from './chords'

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' }

/**
 * Plain text of the composed content: used for search and previews. Each line/block becomes one line.
 * Chrome leaves the first line as bare text and wraps only later lines in <div>, so lines must break at both opening and closing tags.
 */
export function htmlToText(html: string): string {
  return html
    // An empty line (<div><br></div>) is a real line; marked separately so it is not merged with block boundaries.
    .replace(/<(div|p|li|h[1-6]|blockquote)[^>]*>\s*<br\s*\/?>\s*<\/\1>/gi, '\u0001\u0002\u0001')
    .replace(/<\/?(?:div|p|li|h[1-6]|blockquote|ul|ol)[^>]*>/gi, '\u0001')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:nbsp|lt|gt|quot|#39|amp);/g, (e) => ENTITIES[e] ?? e)
    .replace(/\u0001+/g, '\n')
    .replace(/\u0002/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Display name of a song: the name set, or the first line of the lyrics, or "Untitled". */
export function songName(song: { title: string; content: string }): string {
  return song.title.trim() || stripChords(htmlToText(song.content)).split('\n')[0]?.trim().slice(0, 60) || 'Chưa đặt tên'
}

/** Default name of a new song: "Composition 07/12/2026 13:38:05" (shown to the user in Vietnamese). */
export function defaultTitle(now = new Date()): string {
  return `Sáng tác ${formatStamp(now)}`
}


export const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Number of semitones → display text: "+2", "−3", "Original". */
export const semitoneLabel = (n: number) => (n === 0 ? 'Gốc' : `${n > 0 ? '+' : '−'}${Math.abs(n)}`)
