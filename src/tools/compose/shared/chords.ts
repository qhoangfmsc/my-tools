/** Chords written right in the lyrics, between two square brackets: "Rain [Am]falls on the [G]street". */
const CHORD = /\[([A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M)?\d*(?:\/[A-G][#b]?)?)\]/g

export interface Part {
  /** The chord that comes before this stretch of text (if any). */
  chord?: string
  text: string
}

/** Splits chords from a line: plain text and the segments carrying chords. Brackets that are not chords are kept as text. */
export function parseChords(raw: string): { text: string; parts: Part[] } {
  const parts: Part[] = []
  let last = 0
  let chord: string | undefined
  for (const m of raw.matchAll(CHORD)) {
    const before = raw.slice(last, m.index)
    if (before || chord) parts.push({ chord, text: before })
    chord = m[1]
    last = m.index + m[0].length
  }
  const rest = raw.slice(last)
  if (rest || chord) parts.push({ chord, text: rest })
  const clean = parts.map((p) => p.text).join('')
  return { text: clean, parts: parts.length ? parts : [{ text: '' }] }
}

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

function shiftNote(note: string, steps: number): string {
  const at = SHARP.indexOf(note) >= 0 ? SHARP.indexOf(note) : FLAT.indexOf(note)
  if (at < 0) return note
  const to = (((at + steps) % 12) + 12) % 12
  // A root chord with a flat keeps the flat; otherwise sharps are used.
  return (note.includes('b') ? FLAT : SHARP)[to]!
}

/** Shifts a chord up/down by `steps` semitones, including the bass note ("C/E"). */
export function transposeChord(chord: string, steps: number): string {
  if (!steps) return chord
  return chord.replace(/[A-G][#b]?/g, (note) => shiftNote(note, steps))
}

/** Strips chords from a long text (many lines): used for previews and search. */
export const stripChords = (text: string) => parseChords(text).text
