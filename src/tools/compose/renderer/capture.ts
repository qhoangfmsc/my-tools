import { closeStream, openMic } from '../../../core/renderer/audio/mic'
import { rms } from '../../../core/shared/audio'
import { encodeWav } from '../../../core/shared/wav'
import { LIMITS } from '../shared/types'

export interface Capture {
  /** Stops and returns the recording. */
  stop(): { wav: Uint8Array; seconds: number }
  /** Stops and discards the recording. */
  cancel(): void
}

/**
 * Records the microphone as raw PCM (uncompressed, no noise/echo filtering because singing needs the sound intact).
 * `onLevel` is called continuously with loudness 0..1; `onLimit` when the time limit is reached.
 */
export async function startCapture(onLevel: (level: number) => void, onLimit: () => void): Promise<Capture> {
  const stream = await openMic({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } })
  const context = new AudioContext()
  await context.resume()
  const source = context.createMediaStreamSource(stream)
  const node = context.createScriptProcessor(4096, 1, 1)
  const silent = context.createGain()
  silent.gain.value = 0
  const chunks: Float32Array[] = []
  let frames = 0
  let limited = false
  node.onaudioprocess = (event) => {
    const data = event.inputBuffer.getChannelData(0)
    chunks.push(data.slice())
    frames += data.length
    onLevel(Math.min(1, rms(data) * 4))
    if (!limited && frames >= context.sampleRate * LIMITS.takeSeconds) {
      limited = true
      onLimit()
    }
  }
  // ScriptProcessor only runs when connected to the speaker; connect through gain 0 so you do not hear yourself again.
  source.connect(node)
  node.connect(silent)
  silent.connect(context.destination)

  const sampleRate = context.sampleRate
  const release = () => {
    node.onaudioprocess = null
    source.disconnect()
    node.disconnect()
    closeStream(stream)
    void context.close()
    onLevel(0)
  }
  return {
    stop() {
      release()
      const samples = new Float32Array(frames)
      let at = 0
      for (const chunk of chunks) {
        samples.set(chunk, at)
        at += chunk.length
      }
      return { wav: encodeWav(samples, sampleRate), seconds: frames / sampleRate }
    },
    cancel: release
  }
}
