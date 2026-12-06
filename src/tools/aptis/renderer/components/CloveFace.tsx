/** Nhân vật Clove (hình vẽ của tool Nhân vật) mấp máy miệng khi app đang đọc. */
import { useEffect, useRef } from 'react'
import { Clove } from '../../../avatar/renderer/Clove'
import { DEFAULT_SETTINGS, type Effect, type Expression } from '../../../avatar/shared/types'

const SETTINGS = { ...DEFAULT_SETTINGS, background: 'none' as const, auto: false }

export function CloveFace({ mood = 'normal', effect, className = 'w-[190px]' }: { mood?: Expression; effect?: Effect; className?: string }) {
  // Có cử động riêng thì khai thành một quy tắc "đang nói" như tool Nhân vật.
  const settings = effect ? { ...SETTINGS, auto: true, rules: [{ id: effect, at: 1, face: mood, effect }] } : SETTINGS
  const level = useRef(0)
  useEffect(() => {
    // Giọng đọc của máy không cho đo âm lượng, nên giả một mức dao động trong lúc đang đọc.
    const timer = setInterval(() => (level.current = speechSynthesis.speaking ? 0.03 + Math.random() * 0.05 : 0), 90)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className={`pointer-events-none aspect-[1000/776] shrink-0 ${className}`} aria-hidden>
      <Clove settings={settings} expression={mood} demo={null} level={level} />
    </div>
  )
}
