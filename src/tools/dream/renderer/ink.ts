/** Shared outline and colour helpers for the hand-built character drawing. */
export const INK = '#2a1c2e'
export const line = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** Mixes colour: negative `amount` darkens (towards purple), positive lightens. */
export function tint(color: string, amount: number) {
  const target = amount < 0 ? [45, 20, 70] : [255, 250, 240]
  const t = Math.abs(amount)
  return `#${[0, 1, 2].map((i) => Math.round(parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) * (1 - t) + target[i]! * t).toString(16).padStart(2, '0')).join('')}`
}
/** Tattoo ink. */
export const TATTOO = '#26324d'
