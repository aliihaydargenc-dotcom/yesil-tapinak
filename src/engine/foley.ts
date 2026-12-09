// Organic acoustic-inspired procedural foley buffers (bamboo, bowstring, ember, jade chime, crystal, steel).
interface FoleyProfile {
  duration: number
  decay: number
  freq: number
  freqEnd: number
  harmonic: number
  noiseBand: number
  noiseMix: number
  toneMix: number
}

const PROFILES: Record<string, FoleyProfile> = {
  // Warm bamboo staff impact
  monk: { duration: 0.14, decay: 34, freq: 210, freqEnd: 135, harmonic: 1.58, noiseBand: 0.28, noiseMix: 0.42, toneMix: 0.55 },
  // Crisp bowstring twang + airy arrow release
  archer: { duration: 0.12, decay: 40, freq: 620, freqEnd: 410, harmonic: 2.02, noiseBand: 0.55, noiseMix: 0.48, toneMix: 0.42 },
  // Soft ember whoosh + low flame bloom
  mage: { duration: 0.24, decay: 18, freq: 130, freqEnd: 75, harmonic: 1.41, noiseBand: 0.14, noiseMix: 0.65, toneMix: 0.28 },
  // Jade spirit bell / pentatonic chime
  shaman: { duration: 0.26, decay: 16, freq: 528, freqEnd: 520, harmonic: 2.41, noiseBand: 0.35, noiseMix: 0.12, toneMix: 0.62 },
  // Crystalline sky-blade shimmer
  sage: { duration: 0.22, decay: 20, freq: 880, freqEnd: 760, harmonic: 2.75, noiseBand: 0.48, noiseMix: 0.24, toneMix: 0.52 },
  // Sharp katana wind slash
  dragon: { duration: 0.19, decay: 24, freq: 340, freqEnd: 180, harmonic: 2.95, noiseBand: 0.62, noiseMix: 0.58, toneMix: 0.36 },
}

export function createFoley(context: AudioContext) {
  let seed = 58197
  return Object.fromEntries(Object.entries(PROFILES).map(([key, p]) => {
    const sampleRate = context.sampleRate
    const length = Math.ceil(sampleRate * p.duration)
    const buffer = context.createBuffer(1, length, sampleRate)
    const samples = buffer.getChannelData(0)
    let lp1 = 0
    let lp2 = 0
    let phase = 0
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = seed / 0x80000000 - 1
      lp1 += (noise - lp1) * p.noiseBand
      lp2 += (lp1 - lp2) * (p.noiseBand * 0.35)
      const bandNoise = lp1 - lp2

      const time = i / sampleRate
      const tNorm = time / p.duration
      const instFreq = p.freq + (p.freqEnd - p.freq) * (1 - Math.exp(-time * 18))
      phase += (Math.PI * 2 * instFreq) / sampleRate

      const tone = Math.sin(phase) * 0.72 + Math.sin(phase * p.harmonic) * 0.28
      const attack = Math.min(1, time * 420)
      const release = Math.min(1, (1 - tNorm) * 14)
      const env = attack * Math.exp(-time * p.decay) * release
      samples[i] = Math.tanh((bandNoise * p.noiseMix + tone * p.toneMix) * env * 1.15) * 0.82
    }
    return [`foley_${key}`, buffer]
  }))
}
