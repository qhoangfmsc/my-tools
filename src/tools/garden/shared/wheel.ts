/**
 * Vòng quay may mắn: các ô vẽ bằng nhau, cơ hội trúng mỗi ô khác nhau và đổi theo kỹ năng may mắn.
 * Đây là nơi DUY NHẤT ra cây và chậu Legend, Mythic.
 */
export interface Slice {
  /** Phần vạn cơ hội trúng khi chưa có may mắn; tất cả các ô cộng lại là 10000. */
  weight: number
  /** Mỗi cấp may mắn cộng thêm hoặc bớt đi chừng này phần vạn. */
  luck: number
  gold?: number
  gems?: number
  fertilizer?: number
  /** 'any' là bậc thường (Common tới Epic), quay theo tỉ lệ thường. */
  seed?: 'any' | 'legend' | 'mythic'
  pot?: 'any' | 'legend' | 'mythic'
}

/** Xếp theo vị trí trên vòng quay, ô quý nằm xen kẽ. May mắn lấy bớt từ ô ít vàng, chia cho các ô xịn. */
export const SLICES: readonly Slice[] = [
  { weight: 2800, luck: -66, gold: 30 },
  { weight: 2000, luck: 0, seed: 'any' },
  { weight: 100, luck: 10, pot: 'legend' },
  { weight: 900, luck: 20, gems: 5 },
  { weight: 1680, luck: 0, pot: 'any' },
  { weight: 10, luck: 3, seed: 'mythic' },
  { weight: 1200, luck: 20, gold: 150 },
  { weight: 100, luck: 10, seed: 'legend' },
  { weight: 1200, luck: 0, fertilizer: 1 },
  { weight: 10, luck: 3, pot: 'mythic' }
]

export const weightOf = (slice: Slice, luck: number) => slice.weight + slice.luck * luck

export function rollSlice(random: () => number, luck = 0): number {
  let left = random() * 10000
  const index = SLICES.findIndex((slice) => (left -= weightOf(slice, luck)) < 0)
  return Math.max(0, index)
}

/** Cứ chừng này lại có một lượt quay miễn phí. */
export const FREE_SPIN_MS = 4 * 60 * 60_000
export const SPIN_COST = 100

export const freeSpinIn = (lastFree: number, now: number) => Math.max(0, lastFree + FREE_SPIN_MS - now)
