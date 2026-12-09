let context: AudioContext | null = null

/** A short "tick" sound to count the beat; the last one is higher to signal the start. */
export function beep(last = false) {
  context ??= new AudioContext()
  void context.resume()
  const osc = context.createOscillator()
  const gain = context.createGain()
  osc.frequency.value = last ? 1320 : 880
  gain.gain.setValueAtTime(0.25, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12)
  osc.connect(gain).connect(context.destination)
  osc.start()
  osc.stop(context.currentTime + 0.13)
}
