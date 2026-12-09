/** Looks up rhymes in the built-in dictionary (instant, costs no AI call). Pure functions: takes the dictionary text in so it can be tested. */
import { rhymesOf } from '../shared/rhyme'

export type RhymeIndex = Map<string, string[]>

/** One word or phrase per line, ordered from common to rare. Grouped by "syllable rhyme", e.g. "ây|u". */
export function buildIndex(text: string): RhymeIndex {
  const index: RhymeIndex = new Map()
  for (const word of text.split('\n')) {
    const rhymes = word ? rhymesOf(word) : null
    if (!rhymes) continue
    const key = rhymes.map((r) => r.key).join('|')
    const list = index.get(key)
    if (list) list.push(word)
    else index.set(key, [word])
  }
  return index
}

/** Phrases rhyming with the highlighted text; prefers phrases with the same tone in every syllable, then by frequency. */
export function lookupRhymes(index: RhymeIndex, selection: string, limit = 24): string[] {
  const own = rhymesOf(selection)
  if (!own) return []
  const self = selection.trim().replace(/\s+/g, ' ').toLowerCase()
  const found = (index.get(own.map((r) => r.key).join('|')) ?? []).filter((w) => w !== self)
  const sameTone = (w: string) => rhymesOf(w)!.every((r, i) => r.van === own[i]!.van)
  return [...found.filter(sameTone), ...found.filter((w) => !sameTone(w))].slice(0, limit)
}
