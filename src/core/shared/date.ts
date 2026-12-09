/** Date and time by the machine's clock, shared by check-ins, reminders and statistics. */

const two = (n: number) => String(n).padStart(2, '0')

/** Date as YYYY-MM-DD by the machine's clock. */
export const dateKey = (date: Date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

const utc = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d)
}

/** Number of days from `from` to `to`. Counted by calendar, not by 24 hours, so it does not drift when daylight saving changes. */
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000)

/** Whether the current hour is within [from, to); also accepts fractions, 12.5 is 12:30. */
export const within = (now: Date, from: number, to: number) => {
  const hour = now.getHours() + now.getMinutes() / 60
  return hour >= from && hour < to
}
