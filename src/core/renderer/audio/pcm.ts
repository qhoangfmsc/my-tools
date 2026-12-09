/** Gets single-channel PCM from the microphone (running) or from a finished recording. */
import { SAMPLE_RATE } from '../../shared/audio'
import workletUrl from './pcm-worklet.js?url&no-inline'

/** AudioContext runs at 16 kHz with the sample collector already loaded. Remember to `close()` after use. */
export async function createPcmContext(sampleRate = SAMPLE_RATE): Promise<AudioContext> {
  const context = new AudioContext({ sampleRate })
  await context.audioWorklet.addModule(new URL(workletUrl, document.baseURI).href)
  await context.resume()
  return context
}

/** Calls `onBlock` for every 2048-sample block of `stream`. `context` comes from `createPcmContext`. */
export function tapPcm(context: AudioContext, stream: MediaStream, onBlock: (samples: Float32Array) => void): void {
  const node = new AudioWorkletNode(context, 'pcm', { channelCount: 1, channelCountMode: 'explicit' })
  node.port.onmessage = (event: MessageEvent<Float32Array>) => onBlock(event.data)
  context.createMediaStreamSource(stream).connect(node)
  // Connected to the destination through a gain of 0 so the worklet runs without playing the sound back.
  const mute = context.createGain()
  mute.gain.value = 0
  node.connect(mute).connect(context.destination)
}

/** Converts a browser recording (webm…) to single-channel PCM, e.g. to hand to Whisper. */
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
