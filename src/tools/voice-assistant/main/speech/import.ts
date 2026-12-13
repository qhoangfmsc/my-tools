import { spawn } from 'node:child_process'
import { SAMPLE_RATE } from '../audio/segmenter'

/** Extracts audio from an audio/video file into 16 kHz mono PCM, pushing it in gradually to save RAM. */
export async function decodeFile(
  ffmpeg: string,
  file: string,
  onSamples: (samples: Float32Array) => Promise<void>,
  signal: AbortSignal
): Promise<void> {
  const child = spawn(
    ffmpeg,
    // The whitelist stops a crafted file from making ffmpeg fetch addresses or follow playlists.
    ['-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'file,pipe', '-i', file, '-vn', '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', 'pipe:1'],
    { stdio: ['ignore', 'pipe', 'pipe'], signal }
  )
  let stderr = ''
  child.stderr.on('data', (d) => (stderr = (stderr + d).slice(-1000)))
  const done = new Promise<number | null>((resolve, reject) => {
    child.once('error', reject)
    child.once('close', resolve)
  })
  done.catch(() => {})
  let rest = Buffer.alloc(0)
  try {
    for await (const chunk of child.stdout) {
      const data = Buffer.concat([rest, chunk as Buffer])
      const usable = data.length - (data.length % 4)
      rest = data.subarray(usable)
      const samples = new Float32Array(usable / 4)
      for (let i = 0; i < samples.length; i++) samples[i] = data.readFloatLE(i * 4)
      await onSamples(samples)
      if (signal.aborted) return
    }
    const code = await done
    if (code !== 0) throw new Error(`ffmpeg không đọc được file: ${stderr.trim().slice(-300)}`)
  } catch (error) {
    if (!signal.aborted) throw error
  }
}
