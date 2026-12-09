/** The Globe character (the Avatar tool's drawing) moves its mouth while the app is reading aloud. */
import { useEffect, useRef } from 'react'
import { Globe } from '../../../avatar/renderer/Globe'
import { DEFAULT_SETTINGS, type Effect, type Expression } from '../../../avatar/shared/types'

const SETTINGS = { ...DEFAULT_SETTINGS, background: 'none' as const, auto: false }

export function GlobeFace({ mood = 'normal', effect, className = 'w-[190px]' }: { mood?: Expression; effect?: Effect; className?: string }) {
  // If it has its own motion, declare it as one "speaking" rule like the Avatar tool.
  const settings = effect ? { ...SETTINGS, auto: true, rules: [{ id: effect, at: 1, face: mood, effect }] } : SETTINGS
  const level = useRef(0)
  useEffect(() => {
    // The machine's voice gives no loudness measurement, so fake a fluctuating level while it reads.
    const timer = setInterval(() => (level.current = speechSynthesis.speaking ? 0.03 + Math.random() * 0.05 : 0), 90)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className={`pointer-events-none aspect-[1000/776] shrink-0 ${className}`} aria-hidden>
      <Globe settings={settings} expression={mood} demo={null} level={level} />
    </div>
  )
}
