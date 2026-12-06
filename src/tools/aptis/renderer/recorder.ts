import { useEffect, useRef, useState } from 'react'
import { reportError } from '../../../core/renderer/store'
import { SAMPLE_RATE } from '../shared/audio'
import { api } from './api'
import { stopSpeaking } from './speech'

export interface Recording {
  /** Lời máy chép được; rỗng là không nghe thấy gì. */
  text: string
  url: string
  seconds: number
}

/** Đổi bản ghi của trình duyệt sang PCM 16 kHz một kênh cho Whisper. */
async function toPcm(blob: Blob): Promise<Float32Array> {
  const context = new AudioContext()
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer())
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * SAMPLE_RATE)), SAMPLE_RATE)
    const source = offline.createBufferSource()
    source.buffer = audio
    source.connect(offline.destination)
    source.start()
    return (await offline.startRendering()).getChannelData(0).slice()
  } finally {
    void context.close()
  }
}

export type Phase = 'idle' | 'recording' | 'reading'

/** Ghi âm tối đa `max` giây rồi chép lời. Bản ghi chỉ nằm trong bộ nhớ. */
export function useRecorder(max: number, onResult: (recording: Recording) => void) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [left, setLeft] = useState(max)
  const media = useRef<MediaRecorder | null>(null)
  const alive = useRef(true)
  const url = useRef('')
  const done = useRef(onResult)
  done.current = onResult

  const stop = () => {
    if (media.current?.state === 'recording') media.current.stop()
  }
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stop()
      if (url.current) URL.revokeObjectURL(url.current)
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
      stopSpeaking()
      if (!(await api.speech.allow())) throw new Error('Micro bị từ chối quyền. Mở System Settings → Privacy & Security → Microphone.')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const release = () => stream.getTracks().forEach((t) => t.stop())
      if (!alive.current) return release()
      const chunks: Blob[] = []
      const recorder = new MediaRecorder(stream)
      const began = Date.now()
      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = async () => {
        release()
        if (!alive.current) return
        setPhase('reading')
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType })
          const text = await api.speech.transcribe(await toPcm(blob))
          if (!alive.current) return
          if (url.current) URL.revokeObjectURL(url.current)
          url.current = URL.createObjectURL(blob)
          done.current({ text, url: url.current, seconds: Math.round((Date.now() - began) / 1000) })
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
