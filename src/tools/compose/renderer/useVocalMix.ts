import { useEffect } from 'react'
import { takeUrl } from './takePlayer'
import type { Audio } from './usePlayer'

export interface VocalPart {
  /** Second in the music where the line starts. */
  at: number
  take: string
  seconds: number
}

/**
 * When the music is playing and `enabled`, plays each line's recorded voice exactly when that line starts in the music.
 * Seeking, stopping, or the end of the track stops everything and recomputes from the new position. Voices are not key-shifted with the music.
 */
export function useVocalMix(enabled: boolean, audio: Audio, parts: VocalPart[]) {
  const key = parts.map((p) => `${p.at}:${p.take}`).join('|')
  useEffect(() => {
    if (!enabled || !audio.playing) return
    const started = audio.now()
    const timers: ReturnType<typeof setTimeout>[] = []
    const playing: HTMLAudioElement[] = []
    let alive = true
    const launch = async (part: VocalPart, offset: number) => {
      const media = new Audio(await takeUrl(part.take))
      if (!alive) return
      media.currentTime = Math.max(0, offset)
      playing.push(media)
      void media.play().catch(() => {})
    }
    for (const part of parts) {
      if (part.at + part.seconds <= started) continue
      if (part.at <= started) void launch(part, started - part.at)
      else timers.push(setTimeout(() => void launch(part, 0), (part.at - started) * 1000))
    }
    return () => {
      alive = false
      timers.forEach(clearTimeout)
      playing.forEach((m) => m.pause())
    }
  }, [enabled, audio.playing, audio.epoch, key])
}
