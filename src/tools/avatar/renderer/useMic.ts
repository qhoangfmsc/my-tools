import { useEffect, useRef, useState } from 'react'
import { closeStream, openMic } from '../../../core/renderer/audio/mic'
import { rms } from '../../../core/shared/audio'

/** Listens to the microphone only for loudness; does not record, save or send anything anywhere. */
export function useMic(deviceId: string, enabled: boolean) {
  const level = useRef(0)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!enabled) return
    let stopped = false
    let release = () => {}
    const start = async () => {
      // If the chosen microphone is unplugged, use the default microphone.
      const stream = await openMic({ deviceId, fallback: true, audio: { noiseSuppression: true, autoGainControl: false } })
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 1024
      context.createMediaStreamSource(stream).connect(analyser)
      await context.resume()
      const samples = new Float32Array(analyser.fftSize)
      const timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples)
        level.current = rms(samples)
      }, 30)
      release = () => {
        clearInterval(timer)
        closeStream(stream)
        void context.close()
        level.current = 0
      }
      if (stopped) release()
      else setError('')
    }
    start().catch(() => setError('Không mở được micro. Kiểm tra System Settings → Privacy & Security → Microphone.'))
    return () => {
      stopped = true
      release()
    }
  }, [deviceId, enabled])
  return { level, error }
}
