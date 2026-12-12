import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { SAMPLE_RATE } from '../../shared/audio'
import { encodeWav } from '../../shared/wav'
import { cleanTranscript } from './transcript'

export interface Transcription {
  text: string
  language: string | null
}

export interface SpeechToTextProvider {
  transcribe(samples: Float32Array, language: string): Promise<Transcription>
  dispose(): void
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number }
      server.close(() => resolve(port))
    })
  })
}

/** Keeps whisper-server running in the background so the model loads only once. */
export class WhisperServer implements SpeechToTextProvider {
  private process: ChildProcess | null = null
  private ready: Promise<string> | null = null
  private current = ''

  constructor(private readonly resolve: () => { binary: string | null; model: string }) {}

  start(): Promise<string> {
    const { binary, model } = this.resolve()
    if (this.ready && this.current === model) return this.ready
    this.dispose()
    this.current = model
    const ready = this.launch(binary, model)
    this.ready = ready
    ready.catch(() => {
      if (this.ready === ready) this.ready = null
    })
    return ready
  }

  private async launch(binary: string | null, model: string): Promise<string> {
    if (!binary) throw new Error('Không tìm thấy whisper-server. Chạy: brew install whisper-cpp')
    if (!existsSync(model)) throw new Error(`Thiếu model Whisper: ${model}. Chạy: npm run setup`)
    const port = await freePort()
    const child = spawn(binary, ['-m', model, '--host', '127.0.0.1', '--port', String(port), '-l', 'auto'], {
      stdio: ['ignore', 'ignore', 'pipe']
    })
    this.process = child
    let stderr = ''
    let exited: string | null = null
    child.stderr.on('data', (d) => (stderr = (stderr + d).slice(-2000)))
    child.once('error', (e) => (exited = e.message))
    child.once('exit', (code) => {
      exited = `whisper-server thoát (mã ${code}): ${stderr.slice(-300)}`
      if (this.process === child) {
        this.process = null
        this.ready = null
      }
    })
    const url = `http://127.0.0.1:${port}`
    const deadline = Date.now() + 90_000
    while (Date.now() < deadline) {
      if (exited) throw new Error(exited)
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(1000) })
        if (res.ok) return url
      } catch {
        // server not ready yet
      }
      await new Promise((r) => setTimeout(r, 300))
    }
    child.kill()
    throw new Error('whisper-server khởi động quá lâu, hãy thử lại')
  }

  async transcribe(samples: Float32Array, language: string): Promise<Transcription> {
    const url = await this.start()
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(encodeWav(samples, SAMPLE_RATE))], { type: 'audio/wav' }), 'segment.wav')
    form.append('response_format', 'verbose_json')
    form.append('language', language)
    form.append('temperature', '0')
    const res = await fetch(`${url}/inference`, { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) })
    if (!res.ok) throw new Error(`Whisper lỗi HTTP ${res.status}, hãy thử lại`)
    const json = (await res.json()) as { text?: string; language?: string; detected_language?: string; error?: string }
    if (json.error) throw new Error(`Whisper: ${json.error}`)
    return {
      text: cleanTranscript(json.text ?? ''),
      language: json.detected_language ?? json.language ?? null
    }
  }

  dispose(): void {
    this.process?.kill()
    this.process = null
    this.ready = null
  }
}
