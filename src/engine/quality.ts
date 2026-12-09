export type GfxQualityPref = 'auto' | 'low' | 'medium' | 'high'

export class GraphicsQuality {
  private samples = new Float32Array(45)
  private count = 0
  private slowWindows = 0
  private fastWindows = 0
  private pref: GfxQualityPref = 'auto'
  level = 2

  setPreference(pref: GfxQualityPref) {
    if (this.pref === pref) return
    this.pref = pref
    if (pref === 'low') this.level = 0
    else if (pref === 'medium') this.level = 1
    else if (pref === 'high') this.level = 2
  }

  observe(delta: number) {
    if (this.pref !== 'auto') return
    if (delta <= 0 || delta > 250) return
    this.samples[this.count++] = delta
    if (this.count < this.samples.length) return
    this.count = 0
    const p95 = this.samples.slice().sort()[Math.ceil(this.samples.length * .95) - 1]
    this.slowWindows = p95 > 42 ? this.slowWindows + 1 : 0
    this.fastWindows = p95 < 26 ? this.fastWindows + 1 : 0
    if (this.slowWindows >= 2 && this.level > 0) {
      this.level--
      this.slowWindows = 0
    }
    if (this.fastWindows >= 10 && this.level < 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.level++
      this.fastWindows = 0
    }
  }

  get particleLimit() { return [24, 60, 120][this.level] }
  get mistCount() { return [1, 2, 4][this.level] }
}
