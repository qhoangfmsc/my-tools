import { closeStream, openMic } from '../../../core/renderer/audio/mic'
import { createPcmContext, tapPcm } from '../../../core/renderer/audio/pcm'
import { rms } from '../../../core/shared/audio'
import type { Settings } from '../shared/types'
import { api } from './api'

type Source = 'Microphone' | 'System'

/** Conversation voice: noise filtering, echo cancellation, automatic gain. */
const SPEECH = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }

let context: AudioContext | null = null
let streams: MediaStream[] = []
export const levels: Record<Source, number> = { Microphone: 0, System: 0 }

const SYSTEM_HELP =
  'Không lấy được âm thanh hệ thống. Cấp quyền ở System Settings → Privacy & Security → Screen & System Audio Recording, rồi mở lại app. Nếu đã bật mà vẫn lỗi (hay gặp sau khi cài bản mới), xóa app khỏi danh sách đó rồi thêm lại.'

async function openSystemAudio(): Promise<MediaStream> {
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true })
  } catch {
    throw new Error(SYSTEM_HELP)
  }
  // Only the sound is needed.
  stream.getVideoTracks().forEach((t) => (t.stop(), stream.removeTrack(t)))
  const track = stream.getAudioTracks()[0]
  // Missing permission on macOS: the track is still created but in the ended state.
  if (!track || track.readyState === 'ended') throw new Error(SYSTEM_HELP)
  return stream
}

/** Opens the sources that are on. A failing source gives a warning, as long as at least one source is running. */
export async function startCapture(settings: Settings, warn: (message: string) => void): Promise<Source[]> {
  stopCapture()
  const wanted: [Source, () => Promise<MediaStream>][] = []
  if (settings.useMicrophone) wanted.push(['Microphone', () => openMic({ deviceId: settings.microphoneId, audio: SPEECH })])
  if (settings.useSystemAudio) wanted.push(['System', openSystemAudio])
  if (!wanted.length) throw new Error('Hãy bật ít nhất một nguồn âm thanh')

  const ctx = await createPcmContext()
  context = ctx

  const active: Source[] = []
  const errors: string[] = []
  for (const [source, open] of wanted) {
    try {
      const stream = await open()
      streams.push(stream)
      tapPcm(ctx, stream, (samples) => {
        levels[source] = rms(samples)
        api.audio.push(source, samples)
      })
      stream.getAudioTracks()[0]!.onended = () => warn(`Nguồn ${source === 'System' ? 'âm thanh hệ thống' : 'micro'} đã mất kết nối`)
      active.push(source)
    } catch (error) {
      errors.push((error as Error).message)
    }
  }
  if (!active.length) {
    stopCapture()
    throw new Error(errors.join('\n'))
  }
  errors.forEach(warn)
  return active
}

export function stopCapture(): void {
  streams.forEach(closeStream)
  streams = []
  void context?.close()
  context = null
  levels.Microphone = levels.System = 0
}

