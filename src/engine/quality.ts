export class GraphicsQuality {
  private samples = new Float32Array(45)
  private count = 0
  private slowWindows = 0
  private fastWindows = 0
  level = matchMedia('(pointer: coarse)').matches ? 1 : 2

  observe(delta: number) {
    if (delta <= 0 || delta > 250) return
    this.samples[this.count++] = delta
    if (this.count < this.samples.length) return
    this.count = 0
    const p95 = this.samples.slice().sort()[Math.ceil(this.samples.length * .95) - 1]
    this.slowWindows = p95 > 26 ? this.slowWindows + 1 : 0
    this.fastWindows = p95 < 19 ? this.fastWindows + 1 : 0
    if (this.slowWindows >= 2 && this.level > 0) {
      this.level--
      this.slowWindows = 0
    }
    if (this.fastWindows >= 10 && this.level < 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.level++
      this.fastWindows = 0
    }
  }

  get resolution() { return [.60, .80, 1][this.level] }
  get particleLimit() { return [24, 60, 120][this.level] }
  get mistCount() { return [1, 2, 4][this.level] }
}
