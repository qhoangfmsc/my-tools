/** Lấy PCM một kênh từ micro (đang chạy) hoặc từ một bản ghi đã xong. */
import { SAMPLE_RATE } from '../../shared/audio'
import workletUrl from './pcm-worklet.js?url&no-inline'

/** AudioContext chạy ở 16 kHz, đã nạp sẵn bộ gom mẫu. Dùng xong nhớ `close()`. */
export async function createPcmContext(sampleRate = SAMPLE_RATE): Promise<AudioContext> {
  const context = new AudioContext({ sampleRate })
  await context.audioWorklet.addModule(new URL(workletUrl, document.baseURI).href)
  await context.resume()
  return context
}

/** Cứ mỗi khối 2048 mẫu của `stream` thì gọi `onBlock`. `context` lấy từ `createPcmContext`. */
export function tapPcm(context: AudioContext, stream: MediaStream, onBlock: (samples: Float32Array) => void): void {
  const node = new AudioWorkletNode(context, 'pcm', { channelCount: 1, channelCountMode: 'explicit' })
  node.port.onmessage = (event: MessageEvent<Float32Array>) => onBlock(event.data)
  context.createMediaStreamSource(stream).connect(node)
  // Nối ra đích qua gain 0 để worklet được chạy mà không phát lại tiếng.
  const mute = context.createGain()
  mute.gain.value = 0
  node.connect(mute).connect(context.destination)
}

/** Đổi bản ghi của trình duyệt (webm…) sang PCM một kênh, ví dụ để đưa cho Whisper. */
export async function decodePcm(blob: Blob, sampleRate = SAMPLE_RATE): Promise<Float32Array> {
  const context = new AudioContext()
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer())
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * sampleRate)), sampleRate)
    const source = offline.createBufferSource()
    source.buffer = audio
    source.connect(offline.destination)
    source.start()
    return (await offline.startRendering()).getChannelData(0).slice()
  } finally {
    void context.close()
  }
}
