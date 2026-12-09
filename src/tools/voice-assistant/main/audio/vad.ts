import * as ort from 'onnxruntime-node'
import { SAMPLE_RATE, type SpeechProbability } from './segmenter'

const CONTEXT = 64

let cached: { path: string; session: Promise<ort.InferenceSession> } | null = null

/** Silero VAD v5. Each audio stream needs its own instance because the model has state. */
export async function createSileroVad(modelPath: string): Promise<SpeechProbability> {
  if (cached?.path !== modelPath) {
    cached = {
      path: modelPath,
      session: ort.InferenceSession.create(modelPath, { intraOpNumThreads: 1, interOpNumThreads: 1 })
    }
  }
  const session = await cached.session.catch((error) => {
    cached = null
    throw error
  })
  let state = new ort.Tensor('float32', new Float32Array(2 * 128), [2, 1, 128])
  let context = new Float32Array(CONTEXT)
  const sr = new ort.Tensor('int64', BigInt64Array.from([BigInt(SAMPLE_RATE)]), [])
  return async (frame) => {
    const input = new Float32Array(CONTEXT + frame.length)
    input.set(context)
    input.set(frame, CONTEXT)
    context = input.slice(input.length - CONTEXT)
    const out = await session.run({ input: new ort.Tensor('float32', input, [1, input.length]), state, sr })
    state = out.stateN as typeof state
    return (out.output!.data as Float32Array)[0]!
  }
}
