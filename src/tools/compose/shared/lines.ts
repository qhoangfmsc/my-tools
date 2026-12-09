import { parseChords, type Part } from './chords'
import { htmlToText } from './text'
import { LIMITS } from './types'

export type LyricBlock = { kind: 'heading'; text: string } | { kind: 'line'; text: string; key: string; parts: Part[] }

const HEADING = '\u0004'
/** End of a sentence: after a period, question mark, exclamation mark or ellipsis, followed by whitespace. "3.5" is not split because there is no whitespace after the period. */
const SENTENCE_END = /(?<=[.!?…])\s+/u

/** Key matching a line to its recordings: ignores case, extra whitespace and trailing punctuation, so adding a period does not lose the recordings. */
export const lineKey = (text: string) =>
  text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').replace(/[\s.,;:!?…]+$/u, '').trim().slice(0, LIMITS.label)

/** The text stored with a recording so we know which line it belongs to. */
export const lineLabel = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, LIMITS.label)

/**
 * Lyrics split into lines to sing and record: each row is a line, and a long row is also split at periods/question/exclamation marks.
 * A row written as "Section name" (Verse, Chorus…) becomes a group heading, not a sung line. A chord [Am] is separated from the line's text.
 */
export function lyricBlocks(html: string): LyricBlock[] {
  const marked = html.replace(/<h[1-6][^>]*>/gi, (tag) => `${tag}${HEADING}`)
  const blocks: LyricBlock[] = []
  for (const row of htmlToText(marked).split('\n')) {
    const heading = row.startsWith(HEADING)
    const text = row.replace(HEADING, '').trim()
    if (!text) continue
    if (heading) {
      blocks.push({ kind: 'heading', text })
      continue
    }
    for (const piece of text.split(SENTENCE_END)) {
      const { text: sentence, parts } = parseChords(piece.trim())
      const clean = sentence.trim()
      if (clean) blocks.push({ kind: 'line', text: clean, key: lineKey(clean), parts })
    }
  }
  return blocks
}
