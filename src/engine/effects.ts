import Phaser from 'phaser'
import type { BattleFrame } from './frame'
import type { GraphicsQuality } from './quality'
import { color } from './actors'
import { ImagePool } from './pool'

export class Effects {
  private shapes: Phaser.GameObjects.Graphics
  private sprites: ImagePool
  private labels: Phaser.GameObjects.Text[] = []

  constructor(private scene: Phaser.Scene, layer: Phaser.GameObjects.Layer,
    private labelLayer: Phaser.GameObjects.Layer) {
    this.shapes = scene.add.graphics()
    layer.add(this.shapes)
    this.sprites = new ImagePool(scene, layer)
  }

  draw({ cw: w, ch: h, state }: BattleFrame, quality: GraphicsQuality) {
    const shapes = this.shapes.clear()
    const sprites = this.sprites
    sprites.begin()
    for (const lava of state.lavaZones) {
      const diameter = lava.r * w * 2.4
      sprites.get('glow', lava.x * w, lava.y * h, diameter, diameter * .75)
        .setTint(0xff6225).setAlpha(.63)
    }
    for (const projectile of state.projectiles) {
      const tint = color(projectile.color)
      const x = projectile.x * w
      const y = projectile.y * h
      const angle = Math.atan2((projectile.ty - projectile.y) * h, (projectile.tx - projectile.x) * w)
      const fire = projectile.kind === 'fireball'
      const spirit = projectile.kind === 'spirit'
      if (!fire && !spirit) {
        sprites.get('pixel', x, y, 14, projectile.isCrit ? 3 : 2).setTint(tint).setRotation(angle)
      } else {
        const size = fire ? 26 : 17
        sprites.get('glow', x, y, size, size).setTint(tint)
        sprites.get('spark', x, y, size * .67, size * .67).setTint(0xfff4ce)
      }
      if (quality.level > 0 && projectile.trail.length > 1) {
        const start = projectile.trail[Math.max(0, projectile.trail.length - 4)]
        shapes.lineStyle(fire ? 3 : 1, tint, .32).lineBetween(start.x * w, start.y * h, x, y)
      }
    }
    for (const wave of state.piercingWaves) {
      this.arc(wave.x * w, wave.y * h, 19, wave.ang - .92, wave.ang + .92,
        color(wave.color), Math.min(.82, wave.life / wave.maxLife), 3.8)
    }
    const sweep = state.dragonSweep
    if (sweep) {
      const stride = quality.level === 0 ? 3 : 2
      for (let i = 0; i < sweep.trail.length; i += stride) {
        const position = sweep.trail[i]
        const size = 14 + i / sweep.trail.length * 31
        sprites.get('glow', position.x * w, position.y * h, size, size)
          .setTint(i % 4 === 0 ? 0x3de0a8 : 0xf5c969).setAlpha(.62)
      }
      sprites.get('spark', sweep.x * w, sweep.y * h, 38, 38).setTint(0xeaffee)
    }
    for (const strike of state.skyStrikes) {
      if (strike.delay > 0) continue
      const progress = strike.t / strike.dur
      const x = strike.tx * w
      const y = strike.ty * h
      const tint = color(strike.color)
      shapes.lineStyle(1.6, tint, Math.max(0, 1 - progress))
        .strokeEllipse(x, y, w * strike.splash * 1.8, w * strike.splash * .8)
      for (const offset of strike.offsets.slice(0, quality.level === 0 ? 2 : 5)) {
        const phase = (progress - offset.lag) / .62
        if (phase <= 0 || phase > 1.15) continue
        const tipX = x + offset.ox * w
        const tipY = y + offset.oy * h - h * .25 * Math.max(0, 1 - phase)
        shapes.lineStyle(2.2, 0xfff4cd, .9).lineBetween(tipX, tipY - 22, tipX, tipY)
        shapes.lineStyle(2, tint, .8).lineBetween(tipX - 5, tipY - 17, tipX + 5, tipY - 17)
      }
    }
    for (const fx of state.effects) {
      const x = fx.x * w
      const y = fx.y * h
      const fade = Phaser.Math.Clamp(fx.life / fx.maxLife, 0, 1)
      const progress = 1 - fade
      const radius = fx.r * w * (.38 + progress * .62)
      const tint = color(fx.color)
      if (fx.kind === 'thunder' || fx.kind === 'bolt') {
        const endX = (fx.extra?.tx ?? fx.x) * w
        const endY = (fx.extra?.ty ?? fx.y) * h
        const startY = fx.kind === 'thunder' ? Math.max(0, y - h * .32) : y
        const startX = fx.kind === 'thunder' ? x + 10 : x
        shapes.lineStyle(1 + fade * 2.6, 0xd8fbff, fade).beginPath()
          .moveTo(startX, startY)
          .lineTo((startX + endX) * .5 + Math.sin(fade * 25) * 10, (startY + endY) * .5)
          .lineTo(endX, endY).strokePath()
      }
      if (fx.kind === 'slash_arc') {
        const angle = fx.extra?.dir === -1 ? Math.PI : 0
        this.arc(x, y - 6, radius * 1.35, angle - 1 + progress * .5,
          angle + .62 + progress * .5, tint, fade, 3.8)
      } else if (fx.kind === 'cast_sigil') {
        shapes.lineStyle(2, tint, fade * .83).strokeEllipse(x, y + 5, radius * 2.2, radius * .92)
        shapes.lineStyle(1, tint, fade * .64).strokeTriangle(
          x, y - radius * .25, x - radius * .62, y + radius * .26, x + radius * .62, y + radius * .26)
      } else if (fx.kind !== 'bolt') {
        if (fx.kind === 'burst' && quality.level > 0) {
          sprites.get('glow', x, y, radius * 3, radius * 2).setTint(tint).setAlpha(fade * .54)
        }
        shapes.lineStyle(1.8, tint, fade * .75).strokeCircle(x, y, radius)
      }
    }
    const stride = Math.max(1, Math.ceil(state.particles.length / quality.particleLimit))
    for (let i = 0; i < state.particles.length; i += stride) {
      const particle = state.particles[i]
      const size = particle.r * 3.2
      sprites.get('spark', particle.x * w, particle.y * h, size, size)
        .setTint(color(particle.color)).setAlpha(Math.min(.78, particle.life / particle.maxLife))
    }
    sprites.end()

    let used = 0
    for (const label of state.floatTexts) {
      if (label.numeric && used >= (quality.level === 0 ? 5 : 9)) continue
      let text = this.labels[used]
      if (!text) {
        text = this.scene.add.text(0, 0, '', {
          fontFamily: 'Inter, sans-serif', fontSize: '11px', fontStyle: 'bold',
          stroke: '#120e15', strokeThickness: 3,
        }).setOrigin(.5)
        this.labelLayer.add(text)
        this.labels.push(text)
      }
      used++
      const content = label.count && label.count > 1 ? `${label.text} ×${label.count}` : label.text
      text.setText(content).setColor(label.color)
        .setPosition(Phaser.Math.Clamp(label.x * w, 20, w - 20), Math.max(13, label.y * h))
        .setAlpha(Math.min(1, label.life / (label.maxLife * .5))).setVisible(true)
    }
    for (let i = used; i < this.labels.length; i++) this.labels[i].setVisible(false)
  }

  private arc(x: number, y: number, radius: number, from: number, to: number, tint: number, alpha: number, width: number) {
    this.shapes.lineStyle(width, tint, alpha).beginPath().arc(x, y, radius, from, to).strokePath()
  }
}
