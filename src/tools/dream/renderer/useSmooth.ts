import { useEffect } from 'react'
import { setFrameRate } from '../../../core/renderer/motion/clock'

/** Nhân vật cử động nhanh (đấm, giậm chân) nhìn giật ở nhịp chung. 48 thì nét trong SVG chạy 24 khung/giây. */
export const SMOOTH_RATE = 48

/** Chạy mượt hơn khi màn đang mở, rời đi thì trả về nhịp chung. */
export function useSmooth(rate: number = SMOOTH_RATE): void {
  useEffect(() => {
    setFrameRate(rate)
    return () => setFrameRate(null)
  }, [rate])
}
