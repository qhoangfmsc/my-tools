/** Claude plan usage, read from the CLI's /usage command. */
export interface UsageWindow {
  label: string
  /** Percent used, 0 to 100. */
  percent: number
  /** When refreshing, keep the text the CLI printed as is. */
  resets: string
}

const LABELS: Record<string, string> = { session: 'Phiên 5 giờ', 'week (all models)': 'Tuần này' }

export function parseUsage(text: string): UsageWindow[] {
  return [...text.matchAll(/^Current (.+?): (\d+(?:\.\d+)?)% used(?: · resets (.+))?$/gm)].map((m) => ({
    label: LABELS[m[1]!] ?? m[1]!.replace(/^week/, 'Tuần'),
    percent: Number(m[2]),
    resets: m[3]?.replace(/\s*\(.*\)$/, '') ?? ''
  }))
}
