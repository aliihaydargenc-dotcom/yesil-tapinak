import Phaser from 'phaser'
import type { BattleFrame, EnemyView, Point } from './frame'
import { ImagePool } from './pool'
import { actorTexture } from './skeleton'
import { toScreen, unitBasis } from './projection'

export { actorTexture } from './skeleton'

const CLIPS = { idle: 6, walk: 8, attack: 6, skill: 6, defeat: 6 }
type Clip = keyof typeof CLIPS

function frameName(key: string, clip: Clip, phase: number) {
  const frame = Math.min(CLIPS[clip] - 1, Math.floor(Math.max(0, phase) * CLIPS[clip]))
  return `${key}/${clip}/${frame}`
}

function cycle(time: number) { return time - Math.floor(time) }
export function color(hex: string) { return Phaser.Display.Color.HexStringToColor(hex).color }

interface Move {
  from: Point
  to: Point
  start: number
}

export class Actors {
  private bodies: ImagePool
  private shadows: ImagePool
  private status: Phaser.GameObjects.Graphics
  private marks: Phaser.GameObjects.Graphics
  private positions = new Map<number, Move>()
  private state?: BattleFrame['state']

  constructor(scene: Phaser.Scene, actorLayer: Phaser.GameObjects.Layer,
    groundLayer: Phaser.GameObjects.Layer, hudLayer: Phaser.GameObjects.Layer) {
    this.bodies = new ImagePool(scene, actorLayer)
    this.shadows = new ImagePool(scene, groundLayer)
    this.marks = scene.add.graphics()
    this.status = scene.add.graphics()
    groundLayer.add(this.marks)
    hudLayer.add(this.status)
  }

  draw({ cw: w, ch: h, state, landscape = false }: BattleFrame) {
    if (this.state !== state) {
      this.positions.clear()
      this.state = state
    }
    this.bodies.begin()
    this.shadows.begin()
    this.marks.clear()
    this.status.clear()
    const aliveIds = new Set(state.units.map(unit => unit.id))
    for (const id of this.positions.keys()) if (!aliveIds.has(id)) this.positions.delete(id)
    for (const unit of state.units) {
      let move = this.positions.get(unit.id)
      if (!move || move.to.x !== unit.x || move.to.y !== unit.y) {
        move = { from: move?.to ?? unit, to: { x: unit.x, y: unit.y }, start: state.time }
        this.positions.set(unit.id, move)
      }
      const movement = Math.min(1, Math.max(0, (state.time - move.start) / .24))
      const p = toScreen({ x: Phaser.Math.Linear(move.from.x, move.to.x, movement), y: Phaser.Math.Linear(move.from.y, move.to.y, movement) }, landscape)
      const x = p.x * w, y = p.y * h
      const walking = movement < 1 && move.from !== unit
      const size = unitBasis(w,h,landscape) * (landscape ? (unit.level === 3 ? .19 : .165) : (unit.level === 3 ? .225 : .20))
      const caster = unit.type === 'mage' || unit.type === 'shaman' || unit.type === 'sage'
      const defeated = unit.respawnTimer > 0
      const attacking = unit.animT > 0
      const clip = defeated ? 'defeat' : attacking ? (caster ? 'skill' : 'attack') : walking ? 'walk' : 'idle'
      const phase = defeated ? 1 : attacking ? 1 - unit.animT / Math.max(.01, unit.animDur) :
        walking ? movement : cycle(state.time * 1.6 + unit.id * .31)
      const facing = walking ? (landscape ? move.to.y - move.from.y : move.to.x - move.from.x) < 0 : unit.facing < 0
      const frame = frameName(`${unit.type}_${unit.level}`, clip, phase)
      this.shadows.get('shadow', x, y + size * .02, size * .8, size * .42).setTint(0x000000).setAlpha(.82)
      const actor = `${unit.type}_${unit.level}`
      // Ground-level team accent leaves the licensed silhouette untouched.
      if (!defeated) {
        const accent = unit.level === 3 ? 0xf3ce80 : 0x87e5ba
        this.marks.fillStyle(accent, .10).fillEllipse(x, y, size * .66, size * .25)
        this.marks.lineStyle(1.4, accent, .75).strokeEllipse(x, y, size * .66, size * .25)
      }
      this.bodies.get(frame, x, y - size * .40, size, size, actorTexture(actor))
        .setAlpha(defeated ? .35 : 1).setFlipX(facing).setDepth(100 + y)
      const tint = unit.level === 3 ? 0xf5c969 : 0x8bf5cb
      for (let level = 0; level < unit.level; level++) {
        const offset = (level - (unit.level - 1) * .5) * 7
        this.status.fillStyle(0x111e19).fillCircle(x + offset, y + size * .08, 3.2)
        this.status.fillStyle(tint).fillCircle(x + offset, y + size * .08, 1.8)
      }
      for (const [index, relic] of unit.relics.entries()) {
        this.status.fillStyle(color(relic.color)).fillCircle(x + size * .33, y - size * .2 + index * 8, 2.6)
      }
      if (unit.type === 'monk' && !defeated && unit.hp < unit.maxHp) {
        this.health(x, y - size * .51, size * .58, 3, unit.hp / unit.maxHp, 0x3de0a8, w, h)
      }
    }

    for (const foe of state.defeated) {
      const elapsed = (state.time - foe.defeatedAt) / .33
      if (elapsed < 1) this.enemy(foe, w, h, state.time, landscape, Math.max(0, elapsed))
    }
    for (const foe of state.enemies) {
      if (foe.hp > 0) this.enemy(foe, w, h, state.time, landscape)
    }
    this.bodies.end()
    this.shadows.end()
  }

  private enemy(foe: EnemyView, width: number, height: number, time: number, landscape: boolean, defeat?: number) {
    const p = toScreen(foe, landscape)
    const x = p.x * width, y = p.y * height
    const lift = foe.isFlying ? 13 + Math.sin(time * 6 + foe.id) * 4 : 0
    // A small visual-only size floor improves readability on narrow phones.
    const basis = unitBasis(width,height,landscape)
    const size = basis * Math.max(foe.isBoss ? foe.size * 1.38 : foe.size * 1.20, .083)
    const hurt = defeat !== undefined
    const skill = foe.bossTelegraph > 0 || time - (foe.skillAt ?? -10) < .38
    const attack = time - (foe.attackAt ?? -10) < .31
    const clip = hurt ? 'defeat' : skill ? 'skill' : attack ? 'attack' :
      foe.blockedBy || foe.stunTimer > 0 ? 'idle' : 'walk'
    const phase = defeat ?? (skill && foe.bossTelegraph > 0 ? 1 - foe.bossTelegraph / 1.1 :
      skill ? (time - (foe.skillAt ?? time)) / .38 : attack ? (time - (foe.attackAt ?? time)) / .31 :
        cycle(time * (foe.isBoss ? 1.55 : 2.3) + foe.id * .37))
      const body = this.bodies.get(frameName(foe.img, clip, phase), x, y - size * .40 - lift, size, size, actorTexture(foe.img))
        .setFlipX(foe.facing < 0).setDepth((foe.isFlying ? 2000 : 100) + y)
        .setRotation(hurt ? (foe.facing < 0 ? -1 : 1) * defeat * .65 : 0)
        .setAlpha(hurt ? 1 - defeat * .94 : 1)
      if (!hurt && foe.hitFlash > 0) body.setTint(0xffedba)
    if (hurt) return
    this.shadows.get('shadow', x, y + size * .02, size * .76, size * .39).setTint(0x000000).setAlpha(.82)
    if (foe.isBoss) {
      this.marks.fillStyle(0xff9a66, .12).fillEllipse(x, y, size * .8, size * .31)
      this.marks.lineStyle(2, 0xff9a66, .9).strokeEllipse(x, y, size * .8, size * .31)
    }
    if (foe.bossTelegraph > 0) {
      this.marks.fillStyle(0xff4b35, .13).fillCircle(x, y, basis * .22)
      this.marks.lineStyle(2, 0xff5e41, .85).strokeCircle(x, y, basis * .22)
    }
    if (foe.stunTimer > 0 || foe.slowTimer > 0 || foe.magicResist > 0 || foe.wardCharges > 0 || foe.mutated) {
      const tint = foe.stunTimer > 0 ? 0xe0fcff : foe.slowTimer > 0 ? 0x5ce1e6 : foe.wardCharges > 0 ? 0xf5c969 : 0xb388ff
      this.marks.lineStyle(1.6, tint, .88).strokeEllipse(x, y + size * .02, size * .72, size * .25)
    }
    const tint = foe.burnTimer > 0 ? 0xffa05c : foe.isFlying ? 0x72e6ea : 0xff665e
    const barWidth = Math.max(foe.isBoss ? 42 : 25, size * .65)
    this.health(x, y - size * .87 - lift, barWidth, foe.isBoss ? 6 : 4, foe.hp / foe.maxHp, tint, width, height)
    if (foe.antiHealTimer > 0) {
      this.status.fillStyle(0xca9cff).fillCircle(Math.min(width - 4, x + barWidth * .5 + 4),
        Math.max(3, y - size * .87 - lift + 2), 2.3)
    }
  }

  private health(x: number, y: number, width: number, height: number, fraction: number,
    tint: number, canvasWidth: number, canvasHeight: number) {
    x = Phaser.Math.Clamp(x - width * .5, 2, canvasWidth - width - 2)
    y = Phaser.Math.Clamp(y, 2, canvasHeight - height - 2)
    this.status.fillStyle(0x101413, 1).fillRect(x - 1.5, y - 1.5, width + 3, height + 3)
    this.status.fillStyle(0x483239).fillRect(x, y, width, height)
    const fill = width * Phaser.Math.Clamp(fraction, 0, 1)
    this.status.fillStyle(tint).fillRect(x, y, fill, height)
    if (fill > 1) this.status.fillStyle(0xffffff, .28).fillRect(x, y, fill, 1)
  }
}
