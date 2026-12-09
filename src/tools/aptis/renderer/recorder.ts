import { useEffect, useRef } from 'react'
import { decodePcm } from '../../../core/renderer/audio/pcm'
import { useRecorder as useCoreRecorder } from '../../../core/renderer/audio/useRecorder'
import { api } from './api'
import { stopSpeaking } from './speech'

export interface Recording {
  /** Text the machine transcribed; empty means nothing was heard. */
  text: string
  url: string
  seconds: number
}

/** Records up to `max` seconds then transcribes it as English. */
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
  // While a model is being read aloud, stop it so the microphone does not capture the machine's voice.
  return { ...recorder, start: () => (stopSpeaking(), recorder.start()) }
}
