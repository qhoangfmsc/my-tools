export const AUTO_REPLY_DELAY = { min: 1, max: 30, step: 0.5 } as const

/** Clamps the number the user typed into the allowed range, rounded to half-second steps; a bad entry uses the fallback value. */
export function clampDelay(value: string | number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value.trim().replace(',', '.') || NaN)
  if (!Number.isFinite(n)) return fallback
  const { min, max, step } = AUTO_REPLY_DELAY
  return Math.min(max, Math.max(min, Math.round(n / step) * step))
}
