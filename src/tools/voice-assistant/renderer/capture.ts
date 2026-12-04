import workletUrl from './pcm-worklet.js?url&no-inline'
import type { Settings } from '../shared/types'
import { api } from './api'

type Source = 'Microphone' | 'System'

let context: AudioContext | null = null
let streams: MediaStream[] = []
export const levels: Record<Source, number> = { Microphone: 0, System: 0 }

async function openMicrophone(deviceId: string): Promise<MediaStream> {
  const base = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { ...base, deviceId: { exact: deviceId } } : base
    })
  } catch (error) {
    const name = (error as DOMException).name
    if (name === 'NotAllowedError') throw new Error('Micro bị từ chối quyền. Mở System Settings → Privacy & Security → Microphone.')
    if (name === 'NotFoundError' || name === 'OverconstrainedError') throw new Error('Không tìm thấy micro đã chọn. Kiểm tra lại trong Cài đặt.')
    throw error
  }
}

const SYSTEM_HELP =
  'Không lấy được âm thanh hệ thống. Cấp quyền ở System Settings → Privacy & Security → Screen & System Audio Recording, rồi mở lại app. Nếu đã bật mà vẫn lỗi (hay gặp sau khi cài bản mới), xóa app khỏi danh sách đó rồi thêm lại.'

async function openSystemAudio(): Promise<MediaStream> {
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true })
  } catch {
    throw new Error(SYSTEM_HELP)
  }
  // Chỉ cần tiếng.
  stream.getVideoTracks().forEach((t) => (t.stop(), stream.removeTrack(t)))
  const track = stream.getAudioTracks()[0]
  // Thiếu quyền trên macOS: track vẫn được tạo nhưng ở trạng thái ended.
  if (!track || track.readyState === 'ended') throw new Error(SYSTEM_HELP)
  return stream
}

/** Mở các nguồn đã bật. Nguồn nào lỗi thì cảnh báo, miễn còn ít nhất một nguồn chạy. */
export async function startCapture(settings: Settings, warn: (message: string) => void): Promise<Source[]> {
  stopCapture()
  const wanted: [Source, () => Promise<MediaStream>][] = []
  if (settings.useMicrophone) wanted.push(['Microphone', () => openMicrophone(settings.microphoneId)])
  if (settings.useSystemAudio) wanted.push(['System', openSystemAudio])
  if (!wanted.length) throw new Error('Hãy bật ít nhất một nguồn âm thanh')

  const ctx = new AudioContext({ sampleRate: 16000 })
  context = ctx
  await ctx.audioWorklet.addModule(new URL(workletUrl, document.baseURI).href)
  await ctx.resume()

  const active: Source[] = []
  const errors: string[] = []
  for (const [source, open] of wanted) {
    try {
      const stream = await open()
      streams.push(stream)
      const node = new AudioWorkletNode(ctx, 'pcm', { channelCount: 1, channelCountMode: 'explicit' })
      node.port.onmessage = (e: MessageEvent<Float32Array>) => {
        let sum = 0
        for (const v of e.data) sum += v * v
        levels[source] = Math.sqrt(sum / e.data.length)
        api.audio.push(source, e.data)
      }
      ctx.createMediaStreamSource(stream).connect(node)
      // Nối ra đích qua gain 0 để worklet được chạy mà không phát lại tiếng.
      const mute = ctx.createGain()
      mute.gain.value = 0
      node.connect(mute).connect(ctx.destination)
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
  for (const stream of streams) stream.getTracks().forEach((t) => ((t.onended = null), t.stop()))
  streams = []
  void context?.close()
  context = null
  levels.Microphone = levels.System = 0
}

export const isCapturing = () => context !== null
