import { useEffect, useRef, useState } from 'react'

/** Nghe micro chỉ để lấy độ to; không ghi, không lưu, không gửi đi đâu. */
export function useMic(deviceId: string, enabled: boolean) {
  const level = useRef(0)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!enabled) return
    let stopped = false
    let release = () => {}
    const start = async () => {
      const audio = { noiseSuppression: true, autoGainControl: false }
      const stream = await navigator.mediaDevices
        .getUserMedia({ audio: deviceId ? { ...audio, deviceId: { exact: deviceId } } : audio })
        // Micro đã chọn bị rút thì dùng micro mặc định.
        .catch(() => navigator.mediaDevices.getUserMedia({ audio }))
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 1024
      context.createMediaStreamSource(stream).connect(analyser)
      await context.resume()
      const samples = new Float32Array(analyser.fftSize)
      const timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples)
        level.current = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length)
      }, 30)
      release = () => {
        clearInterval(timer)
        stream.getTracks().forEach((t) => t.stop())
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
