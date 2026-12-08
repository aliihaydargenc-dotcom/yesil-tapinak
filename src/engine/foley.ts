// Short original noise bursts shaped like bow string, cloth, wood and embers.
const PROFILES = {
  monk: { duration: .16, decay: 31, resonance: 160, mix: .42 },
  archer: { duration: .11, decay: 43, resonance: 540, mix: .52 },
  mage: { duration: .25, decay: 19, resonance: 85, mix: .18 },
  shaman: { duration: .24, decay: 21, resonance: 680, mix: .37 },
  sage: { duration: .19, decay: 24, resonance: 1060, mix: .45 },
  dragon: { duration: .21, decay: 22, resonance: 115, mix: .31 },
}

export function createFoley(context: AudioContext) {
  let seed = 58197
  return Object.fromEntries(Object.entries(PROFILES).map(([key, profile]) => {
    const sampleRate = context.sampleRate
    const buffer = context.createBuffer(1, Math.ceil(sampleRate * profile.duration), sampleRate)
    const samples = buffer.getChannelData(0)
    let low = 0
    let slower = 0
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = seed / 0x80000000 - 1
      low += (noise - low) * .18
      slower += (low - slower) * .04
      const time = i / sampleRate
      const envelope = Math.min(1, time * 1800) * Math.exp(-time * profile.decay) *
        Math.min(1, (profile.duration - time) * 100)
      const phase = Math.PI * 2 * profile.resonance * (time - 1.2 * time * time)
      const body = Math.sin(phase) + .23 * Math.sin(phase * 2.09)
      samples[i] = ((low - slower) * 1.5 + body * profile.mix) * envelope
    }
    return [`foley_${key}`, buffer]
  }))
}
