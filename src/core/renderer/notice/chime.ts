/**
 * The Our Globe notice sound: two soft bell notes going up ("ding-ding"), synthesised so there is no audio file to ship.
 * Phone browsers only allow sound after a tap, so `unlockChime` resumes the audio on the first tap or key press.
 */
let context: AudioContext | null = null
let lastAt = 0
/** Messages arriving one after another ring at most this often (ms). */
const QUIET_MS = 1500

function audio(): AudioContext | null {
  if (context) return context
  const Audio = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  context = Audio ? new Audio() : null
  return context
}

export function unlockChime(): void {
  const resume = () => void audio()?.resume()
  window.addEventListener('pointerdown', resume, { once: true })
  window.addEventListener('keydown', resume, { once: true })
}

/** A bell note: a sine with a quiet octave above it, quick attack and a gentle fade. */
function bell(ctx: AudioContext, out: AudioNode, frequency: number, at: number) {
  for (const [ratio, level] of [[1, 1], [2, 0.18]] as const) {
    const tone = ctx.createOscillator()
    tone.type = 'sine'
    tone.frequency.value = frequency * ratio
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.55)
    tone.connect(gain).connect(out)
    tone.start(at)
    tone.stop(at + 0.6)
  }
}

export function playChime(): void {
  const ctx = audio()
  const now = Date.now()
  if (!ctx || now - lastAt < QUIET_MS) return
  lastAt = now
  // Suspended (no tap yet on a phone, or the browser paused it): try to wake it; if the browser refuses, stay quiet.
  if (ctx.state === 'running') ring(ctx)
  else ctx.resume().then(() => ring(ctx), () => {})
}

function ring(ctx: AudioContext) {
  const out = ctx.createGain()
  out.gain.value = 0.16
  out.connect(ctx.destination)
  // E6 then A6: a bright, friendly rising fourth.
  bell(ctx, out, 1318.5, ctx.currentTime)
  bell(ctx, out, 1760, ctx.currentTime + 0.12)
}
