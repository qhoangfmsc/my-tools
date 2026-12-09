import type { Sky } from '../shared/weather'

const two = (n: number) => String(n).padStart(2, '0')

/** Countdown: "4:05" or "2:04:05". */
export function duration(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  return hours ? `${hours}:${two(minutes)}:${two(total % 60)}` : `${minutes}:${two(total % 60)}`
}

/** A long stretch of time: "3 days 4 hours", "2 hours 5 minutes", "7 minutes". */
export function span(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  const hours = Math.floor(minutes / 60)
  if (hours >= 24) return `${Math.floor(hours / 24)} ngày ${hours % 24} giờ`
  return hours ? `${hours} giờ ${minutes % 60} phút` : `${minutes} phút`
}

const EMOJI: Record<Sky, string> = { clear: '☀️', cloudy: '⛅', fog: '🌫️', rain: '🌧️', snow: '❄️', storm: '⛈️' }

export const skyEmoji = (sky: Sky, night = false) => (night && sky === 'clear' ? '🌙' : EMOJI[sky])
