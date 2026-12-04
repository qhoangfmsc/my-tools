export const AUTO_REPLY_DELAY = { min: 1, max: 30, step: 0.5 } as const

/** Đưa số người dùng gõ về khoảng cho phép, làm tròn theo bước nửa giây; gõ sai thì dùng giá trị dự phòng. */
export function clampDelay(value: string | number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value.trim().replace(',', '.') || NaN)
  if (!Number.isFinite(n)) return fallback
  const { min, max, step } = AUTO_REPLY_DELAY
  return Math.min(max, Math.max(min, Math.round(n / step) * step))
}
