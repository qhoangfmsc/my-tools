import { useEffect, useRef } from 'react'
import { decodePcm } from '../../../core/renderer/audio/pcm'
import { useRecorder as useCoreRecorder, type RecorderPhase } from '../../../core/renderer/audio/useRecorder'
import { api } from './api'
import { stopSpeaking } from './speech'

export interface Recording {
  /** Lời máy chép được; rỗng là không nghe thấy gì. */
  text: string
  url: string
  seconds: number
}

export type Phase = RecorderPhase

/** Ghi âm tối đa `max` giây rồi chép lời tiếng Anh. */
export function useRecorder(max: number, onResult: (recording: Recording) => void) {
  const url = useRef('')
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      if (url.current) URL.revokeObjectURL(url.current)
    }
  }, [])
  const recorder = useCoreRecorder(max, async (blob, seconds) => {
    const text = await api.speech.transcribe(await decodePcm(blob))
    if (!alive.current) return
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = URL.createObjectURL(blob)
    onResult({ text, url: url.current, seconds })
  })
  // Đang đọc mẫu thì ngừng, kẻo micro thu cả tiếng máy.
  return { ...recorder, start: () => (stopSpeaking(), recorder.start()) }
}
