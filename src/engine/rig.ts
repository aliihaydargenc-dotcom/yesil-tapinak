import Phaser from 'phaser'
import { ATLAS } from './pool'
import type { Motion } from './skeleton'

export const DL5_ATLAS = 'dl5-rig'

export type RigRole =
  | 'monk' | 'archer' | 'mage' | 'shaman' | 'sage' | 'dragon'
  | 'wolf' | 'terracotta' | 'imp' | 'healer' | 'assassin' | 'sky_crane'
  | 'stone_golem' | 'spirit_warden'
  | 'boss' | 'boss_frost' | 'boss_emperor'

const VALID_ROLES = new Set<string>([
  'monk', 'archer', 'mage', 'shaman', 'sage', 'dragon',
  'wolf', 'terracotta', 'imp', 'healer', 'assassin', 'sky_crane',
  'stone_golem', 'spirit_warden', 'boss', 'boss_frost', 'boss_emperor'
])

const ROLE_AURA: Record<string, number> = {
  monk: 0xf5c969,
  archer: 0x5ce1e6,
  mage: 0xff7043,
  shaman: 0x3de0a8,
  sage: 0xb388ff,
  dragon: 0x3de0a8,
  boss: 0xff5252,
  boss_frost: 0x5ce1e6,
  boss_emperor: 0xb388ff
}

export function resolveRigRole(key: string): { role: RigRole; isLv3: boolean; isMini: boolean } {
  const isLv3 = key.endsWith('_3')
  const isMini = key === 'mini_golem'
  const base = key.replace(/_\d$/, '')
  if (isMini) return { role: 'stone_golem', isLv3: false, isMini: true }
  if (VALID_ROLES.has(base)) return { role: base as RigRole, isLv3, isMini: false }
  if (base.startsWith('boss_frost')) return { role: 'boss_frost', isLv3: true, isMini: false }
  if (base.startsWith('boss_emperor')) return { role: 'boss_emperor', isLv3: true, isMini: false }
  if (base.startsWith('boss')) return { role: 'boss', isLv3: true, isMini: false }
  return { role: 'terracotta', isLv3: false, isMini: false }
}

interface RigInstance {
  container: Phaser.GameObjects.Container
  aura: Phaser.GameObjects.Image
  lower: Phaser.GameObjects.Image
  upper: Phaser.GameObjects.Image
}

function smooth(v: number) { return v * v * (3 - 2 * v) }
function pulse(p: number, a: number, m: number, b: number) {
  if (p <= a || p >= b) return 0
  return p < m ? smooth((p - a) / (m - a)) : 1 - smooth((p - m) / (b - m))
}

export class RigPool {
  private pool: RigInstance[] = []
  private used = 0

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}

  begin() {
    this.used = 0
  }

  draw(
    roleKey: string,
    motion: Motion,
    phase: number,
    x: number,
    y: number,
    size: number,
    facing: 1 | -1,
    depth: number,
    alpha = 1,
    hitFlash = false
  ) {
    const { role, isLv3, isMini } = resolveRigRole(roleKey)
    const inst = this.getInstance()
    const scale = (size / 146) * (isMini ? 0.82 : 1)
    inst.container.setPosition(x, y).setScale(facing * scale, scale).setDepth(depth).setAlpha(alpha).setVisible(true)

    inst.lower.setTexture(DL5_ATLAS, `${role}/lower`)
    inst.upper.setTexture(DL5_ATLAS, `${role}/upper`)

    const baseTint = hitFlash ? 0xffedba : (isMini ? 0xffcc80 : 0xffffff)
    inst.lower.setTint(baseTint)
    inst.upper.setTint(baseTint)

    const p = Math.max(0, Math.min(1, phase))
    const wave = Math.sin(p * Math.PI * 2)
    const strike = pulse(p, 0.05, 0.42, 0.95)
    const windup = pulse(p, 0, 0.22, 0.45)

    // Controlled class aura for Lv.3 Master units or Skill casts
    const auraColor = ROLE_AURA[role] ?? 0xf5c969
    if (isLv3 || motion === 'skill') {
      const aPulse = 0.28 + Math.abs(wave) * 0.16
      inst.aura.setVisible(true).setTint(auraColor).setAlpha(motion === 'skill' ? 0.48 : aPulse)
        .setScale(1.15 + Math.sin(p * Math.PI * 2) * 0.08, 0.55)
    } else {
      inst.aura.setVisible(false)
    }

    let upX = 0
    let upY = 0
    let upRot = 0
    let upScaleX = 1
    let upScaleY = 1
    let lowY = 0
    let lowRot = 0

    if (motion === 'idle') {
      upY = wave * 2.2
      upScaleY = 1 + wave * 0.024
      upRot = wave * 0.018
    } else if (motion === 'walk') {
      if (role === 'sky_crane') {
        upY = wave * 7
        upScaleX = 1 + wave * 0.06
        lowY = wave * 5
      } else {
        lowY = -Math.abs(wave) * 4.5
        lowRot = wave * 0.13
        upY = -Math.abs(wave) * 5.5
        upRot = -wave * 0.055 + 0.04
      }
    } else if (motion === 'attack') {
      upRot = -0.14 * windup + 0.22 * strike
      upX = -5 * windup + 10 * strike
      upY = -4 * strike
      upScaleX = 1 + 0.07 * strike
      lowRot = -0.07 * strike
    } else if (motion === 'skill') {
      upY = -9 * strike
      upScaleX = 1 + 0.06 * strike
      upScaleY = 1 + 0.06 * strike
      upRot = -0.06 * strike
    } else if (motion === 'defeat') {
      const c = smooth(p)
      inst.container.setRotation(-0.85 * c)
      upY = 14 * c
      lowY = 8 * c
    }

    if (motion !== 'defeat') inst.container.setRotation(0)

    inst.lower.setPosition(0, 22 + lowY).setRotation(lowRot)
    inst.upper.setPosition(upX, 22 + upY).setRotation(upRot).setScale(upScaleX, upScaleY)
  }

  end() {
    for (let i = this.used; i < this.pool.length; i++) {
      this.pool[i].container.setVisible(false)
    }
  }

  private getInstance(): RigInstance {
    if (this.used < this.pool.length) return this.pool[this.used++]
    const aura = this.scene.add.image(0, 62, ATLAS, 'glow').setOrigin(0.5, 0.5).setDisplaySize(130, 62).setVisible(false)
    // Pivot both lower & upper cleanly at the waist/hip line (y = +22 inside 192x192 -> ~61.5%)
    const lower = this.scene.add.image(0, 22, DL5_ATLAS, 'monk/lower').setOrigin(0.5, 0.615)
    const upper = this.scene.add.image(0, 22, DL5_ATLAS, 'monk/upper').setOrigin(0.5, 0.615)
    const container = this.scene.add.container(0, 0, [aura, lower, upper])
    this.layer.add(container)
    const inst: RigInstance = { container, aura, lower, upper }
    this.pool.push(inst)
    this.used++
    return inst
  }
}
