/** Số đo tài nguyên app đang dùng và bốn mức cảnh báo. */

export interface Share {
  /** Phần giao diện (mọi cửa sổ), phần dựng hình, phần chạy nền; và tổng. */
  ui: number
  graphics: number
  background: number
  total: number
}

export interface Usage {
  /** % của một nhân CPU (như Activity Monitor); null khi mới đo một lần, chưa tính được. */
  cpu: Share | null
  /** MB RAM; các tiến trình có dùng chung một ít nên tổng hơi cao hơn thật. */
  memory: Share
  /** % GPU của cả máy, không riêng app này (macOS không cho đo riêng); null nếu không đọc được. */
  gpu: number | null
}

/** 0 xanh lá, 1 vàng, 2 cam, 3 đỏ. */
export type Level = 0 | 1 | 2 | 3

export const LEVEL_NAMES = ['Ổn', 'Hơi bất thường', 'Gần ngưỡng', 'Nên chú ý'] as const

/** Ba ngưỡng bắt đầu mức vàng, cam, đỏ. */
export const LIMITS = {
  cpu: [30, 60, 90],
  memory: [550, 800, 1100],
  gpu: [35, 60, 85]
} as const

export const levelFor = (value: number, limits: readonly number[]) => limits.filter((limit) => value >= limit).length as Level

const MB_PER = { KB: 1 / 1024, MB: 1, GB: 1024 } as const

/** Đọc kết quả lệnh `footprint` của macOS: mã tiến trình → số MB, đúng cách Activity Monitor tính. */
export function parseFootprint(output: string): Map<number, number> {
  return new Map([...output.matchAll(/\[(\d+)\]:.*?Footprint:\s+([\d.]+) (KB|MB|GB)/g)]
    .map(([, pid, size, unit]) => [Number(pid), Number(size) * MB_PER[unit as keyof typeof MB_PER]]))
}
