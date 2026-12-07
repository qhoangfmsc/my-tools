import { useEffect, useRef, useState } from 'react'
import { reportError } from '../store'
import { closeStream, openMic, type MicOptions } from './mic'

export type RecorderPhase = 'idle' | 'recording' | 'working'

/**
 * Nút ghi âm có giới hạn thời gian: ghi tối đa `max` giây rồi đưa bản ghi cho `onRecorded`
 * (trong lúc nó chạy thì `phase` là 'working'). Rời màn giữa chừng thì tự tắt micro, bỏ bản ghi.
 * Bản ghi chỉ nằm trong bộ nhớ.
 */
export function useRecorder(max: number, onRecorded: (blob: Blob, seconds: number) => Promise<void> | void, mic?: MicOptions) {
  const [phase, setPhase] = useState<RecorderPhase>('idle')
  const [left, setLeft] = useState(max)
  const media = useRef<MediaRecorder | null>(null)
  const alive = useRef(true)
  const done = useRef(onRecorded)
  done.current = onRecorded

  const stop = () => {
    if (media.current?.state === 'recording') media.current.stop()
  }
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stop()
    }
  }, [])
  useEffect(() => {
    if (phase !== 'recording') return
    const end = Date.now() + max * 1000
    const timer = setInterval(() => {
      const rest = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(rest)
      if (!rest) stop()
    }, 250)
    return () => clearInterval(timer)
  }, [phase])

  const start = async () => {
    try {
      const stream = await openMic(mic)
      if (!alive.current) return closeStream(stream)
      const chunks: Blob[] = []
      const recorder = new MediaRecorder(stream)
      const began = Date.now()
      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = async () => {
        closeStream(stream)
        if (!alive.current) return
        setPhase('working')
        try {
          await done.current(new Blob(chunks, { type: recorder.mimeType }), Math.round((Date.now() - began) / 1000))
        } catch (error) {
          reportError(error)
        } finally {
          if (alive.current) setPhase('idle')
        }
      }
      recorder.start()
      media.current = recorder
      setLeft(max)
      setPhase('recording')
    } catch (error) {
      setPhase('idle')
      reportError(`Không dùng được micro: ${(error as Error).message}`)
    }
  }
  return { phase, left, start: () => void start(), stop }
}
