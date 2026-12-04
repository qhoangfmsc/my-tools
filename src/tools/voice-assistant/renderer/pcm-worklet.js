// Gom PCM mono thành khối 2048 mẫu (128 ms ở 16 kHz).
class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.buffer = new Float32Array(2048)
    this.length = 0
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0]
    if (!channel) return true
    for (let i = 0; i < channel.length; i++) {
      this.buffer[this.length++] = channel[i]
      if (this.length === this.buffer.length) {
        this.port.postMessage(this.buffer.slice())
        this.length = 0
      }
    }
    return true
  }
}
registerProcessor('pcm', PcmProcessor)
