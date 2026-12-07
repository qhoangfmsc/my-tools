let context: AudioContext | null = null

/** Tiếng "tích" ngắn để đếm nhịp; tiếng cuối cao hơn báo sắp vào. */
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
