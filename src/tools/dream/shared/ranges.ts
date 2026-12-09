/*
 * What applies to each segment of consecutive frames across the whole story (background music, background colour). Each frame belongs to exactly one segment so
 * they never overlap. `choices[i]` is the choice of frame i.
 */
export interface Segment { from: number; to: number; value: string }

/** Sets a choice for the range from frame `from` to `to` (both inclusive), replacing what was there. */
export const applyRange = (choices: string[], from: number, to: number, value: string): string[] =>
  choices.map((c, i) => (i >= from && i <= to ? value : c))

export function segments(choices: string[]): Segment[] {
  const found: Segment[] = []
  choices.forEach((value, i) => {
    const last = found.at(-1)
    if (last?.value === value) last.to = i
    else found.push({ from: i, to: i, value })
  })
  return found
}

/** Where to record a "changes from here" mark to rebuild the segments exactly: [frame number, choice]. `fallback` is the default at the start of the story. */
export const markersOf = (choices: string[], fallback: string): [number, string][] =>
  segments(choices).filter((s) => s.from > 0 || s.value !== fallback).map((s) => [s.from, s.value])
