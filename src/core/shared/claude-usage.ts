/** Mức đã dùng của gói Claude, đọc từ lệnh /usage của CLI. */
export interface UsageWindow {
  label: string
  /** Phần trăm đã dùng, 0 đến 100. */
  percent: number
  /** Lúc làm mới, giữ nguyên chữ CLI in ra. */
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
