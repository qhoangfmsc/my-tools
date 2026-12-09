import { useEffect } from 'react'
import { setFrameRate } from '../../../core/renderer/motion/clock'

/** A character moving fast (punching, stomping) looks jerky at the shared beat. At 48 the strokes in the SVG run at 24 frames/second. */
export const SMOOTH_RATE = 48

/** Runs smoother while the screen is open, and hands back to the shared beat when leaving. */
export function useSmooth(rate: number = SMOOTH_RATE): void {
  useEffect(() => {
    setFrameRate(rate)
    return () => setFrameRate(null)
  }, [rate])
}
