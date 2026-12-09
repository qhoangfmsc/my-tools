/** Measurements of the resources the app uses and the four warning levels. */

export interface Share {
  /** The UI part (all windows), the rendering part, the background part; and the total. */
  ui: number
  graphics: number
  background: number
  total: number
}

export interface Usage {
  /** % of one CPU core (like Activity Monitor); null when measured only once, not computable yet. */
  cpu: Share | null
  /** MB of RAM; processes share a little, so the total is slightly higher than the real figure. */
  memory: Share
  /** % GPU of the whole machine, not just this app (macOS cannot measure it separately); null if it cannot be read. */
  gpu: number | null
}

/** 0 green, 1 yellow, 2 orange, 3 red. */
export type Level = 0 | 1 | 2 | 3

export const LEVEL_NAMES = ['Ổn', 'Hơi bất thường', 'Gần ngưỡng', 'Nên chú ý'] as const

/** Three thresholds where yellow, orange and red begin. */
export const LIMITS = {
  cpu: [30, 60, 90],
  memory: [550, 800, 1100],
  gpu: [35, 60, 85]
} as const

export const levelFor = (value: number, limits: readonly number[]) => limits.filter((limit) => value >= limit).length as Level

const MB_PER = { KB: 1 / 1024, MB: 1, GB: 1024 } as const

/** Reads the output of macOS `footprint`: process id → MB, the way Activity Monitor counts. */
export function parseFootprint(output: string): Map<number, number> {
  return new Map([...output.matchAll(/\[(\d+)\]:.*?Footprint:\s+([\d.]+) (KB|MB|GB)/g)]
    .map(([, pid, size, unit]) => [Number(pid), Number(size) * MB_PER[unit as keyof typeof MB_PER]]))
}
