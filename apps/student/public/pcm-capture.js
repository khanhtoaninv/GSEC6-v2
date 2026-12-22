// AudioWorklet của bộ ghi âm (packages/ui/src/mic.ts): gửi mẫu âm thanh thô về luồng chính theo khối.
// Đặt ở public/ để luôn là một tệp riêng cùng nguồn: CSP `script-src 'self'` chặn tệp nhúng dạng data: hay blob:.
/* global AudioWorkletProcessor, registerProcessor */
class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(2048);
    this.filled = 0;
  }

  process(inputs) {
    const channel = inputs[0]?.[0];
    if (!channel) return true;
    for (const sample of channel) {
      this.block[this.filled++] = sample;
      if (this.filled === this.block.length) {
        this.port.postMessage(this.block.slice());
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor('pcm-capture', PcmCapture);
