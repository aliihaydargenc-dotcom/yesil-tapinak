import Phaser from 'phaser'
import type { BattleFrame, EnemyView, Point } from './frame'
import { ImagePool } from './pool'
import { RigPool } from './rig'

export { actorTexture } from './skeleton'

function cycle(time: number) { return time - Math.floor(time) }
export function color(hex: string) { return Phaser.Display.Color.HexStringToColor(hex).color }

interface Move {
  from: Point
  to: Point
  start: number
}

export class Actors {
  private rig: RigPool
  private shadows: ImagePool
  private status: Phaser.GameObjects.Graphics
  private marks: Phaser.GameObjects.Graphics
  private positions = new Map<number, Move>()
  private state?: BattleFrame['state']

  constructor(scene: Phaser.Scene, actorLayer: Phaser.GameObjects.Layer,
    groundLayer: Phaser.GameObjects.Layer, hudLayer: Phaser.GameObjects.Layer) {
    this.rig = new RigPool(scene, actorLayer)
    this.shadows = new ImagePool(scene, groundLayer)
    this.marks = scene.add.graphics()
    this.status = scene.add.graphics()
    groundLayer.add(this.marks)
    hudLayer.add(this.status)
  }

  draw({ cw: w, ch: h, state }: BattleFrame) {
    if (this.state !== state) {
      this.positions.clear()
      this.state = state
    }
    this.rig.begin()
    this.shadows.begin()
    this.marks.clear()
    this.status.clear()
    for (const unit of state.units) {
      let move = this.positions.get(unit.id)
      if (!move || move.to.x !== unit.x || move.to.y !== unit.y) {
        move = { from: move?.to ?? unit, to: { x: unit.x, y: unit.y }, start: state.time }
        this.positions.set(unit.id, move)
      }
      const movement = Math.min(1, Math.max(0, (state.time - move.start) / .24))
      const x = Phaser.Math.Linear(move.from.x, move.to.x, movement) * w
      const y = Phaser.Math.Linear(move.from.y, move.to.y, movement) * h
      const walking = movement < 1 && move.from !== unit
      // Proportional scale in 1600x900 world: ~64px standard, ~74px master Lv.3
      const size = unit.level === 3 ? 74 : 64
      const caster = unit.type === 'mage' || unit.type === 'shaman' || unit.type === 'sage'
      const defeated = unit.respawnTimer > 0
      const attacking = unit.animT > 0
      const clip = defeated ? 'defeat' : attacking ? (caster ? 'skill' : 'attack') : walking ? 'walk' : 'idle'
      const phase = defeated ? 1 : attacking ? 1 - unit.animT / Math.max(.01, unit.animDur) :
        walking ? movement : cycle(state.time * 1.6 + unit.id * .31)
      const facing = walking ? move.to.x - move.from.x < 0 : unit.facing < 0
      this.shadows.get('shadow', x, y + size * .24, size * .72, size * .34).setTint(0x000000).setAlpha(.62)
      if (!defeated) {
        const allyColor = unit.level === 3 ? 0xf5c969 : 0x3de0a8
        this.marks.lineStyle(1.4, allyColor, unit.level === 3 ? .52 : .38).strokeEllipse(x, y + size * .24, size * .66, size * .24)
      }
      const actor = `${unit.type}_${unit.level === 3 ? 3 : 1}`
      this.rig.draw(actor, clip, phase, x, y - size * .14, size, facing ? -1 : 1,
        100 + y, defeated ? .35 : 1)

      const tint = unit.level === 3 ? 0xf5c969 : 0x8bf5cb
      for (let level = 0; level < unit.level; level++) {
        const offset = (level - (unit.level - 1) * .5) * 7
        this.status.fillStyle(0x111e19, .9).fillCircle(x + offset, y + size * .34, 2.8)
        this.status.fillStyle(tint).fillCircle(x + offset, y + size * .34, 1.6)
      }
      for (const [index, relic] of unit.relics.entries()) {
        this.status.fillStyle(color(relic.color)).fillCircle(x + size * .36, y - size * .22 + index * 7, 2.4)
      }
      if (unit.type === 'monk' && !defeated && unit.hp < unit.maxHp) {
        this.health(x, y - size * .58, 30, 3, unit.hp / unit.maxHp, 0x3de0a8, w, h)
      }
    }

    for (const foe of state.defeated) {
      const elapsed = (state.time - foe.defeatedAt) / .33
      if (elapsed < 1) this.enemy(foe, w, h, state.time, Math.max(0, elapsed))
    }
    for (const foe of state.enemies) {
      if (foe.hp > 0) this.enemy(foe, w, h, state.time)
    }
    this.rig.end()
    this.shadows.end()
  }

  private enemy(foe: EnemyView, width: number, height: number, time: number, defeat?: number) {
    const x = foe.x * width
    const y = foe.y * height
    const lift = foe.isFlying ? 18 + Math.sin(time * 6 + foe.id) * 4 : 0
    // Proportional enemy scale based on world height (900): ~44-72px regular, ~94-115px bosses
    const size = height * foe.size * 0.72
    const hurt = defeat !== undefined
    const skill = foe.bossTelegraph > 0 || time - (foe.skillAt ?? -10) < .38
    const attack = time - (foe.attackAt ?? -10) < .31
    const clip = hurt ? 'defeat' : skill ? 'skill' : attack ? 'attack' :
      foe.blockedBy || foe.stunTimer > 0 ? 'idle' : 'walk'
    const phase = defeat ?? (skill && foe.bossTelegraph > 0 ? 1 - foe.bossTelegraph / 1.1 :
      skill ? (time - (foe.skillAt ?? time)) / .38 : attack ? (time - (foe.attackAt ?? time)) / .31 :
        cycle(time * (foe.isBoss ? 1.55 : 2.3) + foe.id * .37))
    const rigKey = (foe.type === 'sky_crane' || foe.type === 'stone_golem' || foe.type === 'mini_golem' || foe.type === 'spirit_warden')
      ? foe.type : foe.img
    this.rig.draw(rigKey, clip, phase, x, y - size * .14 - lift, size,
      foe.facing < 0 ? -1 : 1, (foe.isFlying ? 2000 : 100) + y,
      hurt ? 1 - defeat * .94 : 1, !hurt && foe.hitFlash > 0)

    if (hurt) return
    this.shadows.get('shadow', x, y + size * .22, size * .68, size * .32).setTint(0x000000).setAlpha(foe.isFlying ? .45 : .65)
    this.marks.lineStyle(foe.isBoss ? 1.8 : 1.15, foe.isFlying ? 0x5ce1e6 : 0xff5252, foe.isBoss ? .52 : .32)
      .strokeEllipse(x, y + size * .22, size * .60, size * .22)
    if (foe.bossTelegraph > 0) {
      const pulse = 0.75 + Math.sin(time * 18) * 0.25
      this.marks.fillStyle(0xff4b35, .14 * pulse).fillCircle(x, y, height * .16)
      this.marks.lineStyle(2.5, 0xff5e41, .92 * pulse).strokeCircle(x, y, height * .16)
      this.marks.lineStyle(1.5, 0xffd54f, .75).strokeCircle(x, y, height * .16 * (1 - foe.bossTelegraph / 1.1))
    }
    if (foe.isHealer) {
      const hPulse = 0.45 + Math.sin(time * 4 + foe.id) * 0.25
      this.marks.lineStyle(1.4, 0x3de0a8, hPulse).strokeCircle(x, y + size * .06, size * .48)
    }
    if (foe.magicResist > 0) {
      this.marks.lineStyle(1.8, 0x80deea, .72).strokeCircle(x, y - size * .08, size * .46)
    }
    if (foe.skillAt !== undefined && time - foe.skillAt < 0.45 && foe.type === 'assassin') {
      this.marks.fillStyle(0xb388ff, .22).fillCircle(x, y - size * .06, size * .42)
    }
    if (foe.stunTimer > 0 || foe.slowTimer > 0 || foe.magicResist > 0 || foe.wardCharges > 0 || foe.mutated) {
      const tint = foe.stunTimer > 0 ? 0xe0fcff : foe.slowTimer > 0 ? 0x5ce1e6 : foe.wardCharges > 0 ? 0xf5c969 : 0xb388ff
      this.marks.lineStyle(1.4, tint, .85).strokeEllipse(x, y + size * .14, size * .64, size * .22)
    }
    const tint = foe.burnTimer > 0 ? 0xffa05c : foe.isFlying ? 0x72e6ea : 0xff665e
    const barWidth = foe.isBoss ? 56 : Math.max(24, Math.round(size * .52))
    const barHeight = foe.isBoss ? 5 : 3
    this.health(x, y - size * .56 - lift, barWidth, barHeight, foe.hp / foe.maxHp, tint, width, height)
    if (foe.antiHealTimer > 0) {
      this.status.fillStyle(0xca9cff).fillCircle(Math.min(width - 4, x + barWidth * .5 + 4),
        Math.max(3, y - size * .56 - lift + 1.5), 2.2)
    }
  }

  private health(x: number, y: number, width: number, height: number, fraction: number,
    tint: number, canvasWidth: number, canvasHeight: number) {
    x = Phaser.Math.Clamp(x - width * .5, 2, canvasWidth - width - 2)
    y = Phaser.Math.Clamp(y, 2, canvasHeight - height - 2)
    this.status.fillStyle(0x0c1014, .88).fillRect(x - 1, y - 1, width + 2, height + 2)
    this.status.fillStyle(0x3a262c).fillRect(x, y, width, height)
    this.status.fillStyle(tint).fillRect(x, y, width * Phaser.Math.Clamp(fraction, 0, 1), height)
  }
}
