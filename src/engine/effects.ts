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

  draw({ cw: w, ch: h, state, showDamageNumbers = true }: BattleFrame, quality: GraphicsQuality) {
    const shapes = this.shapes.clear()
    const sprites = this.sprites
    sprites.begin()
    for (const lava of state.lavaZones) {
      const diameter = lava.r * h * 1.9
      sprites.get('glow', lava.x * w, lava.y * h, diameter, diameter * .72)
        .setTint(0xff6225).setAlpha(.34)
    }
    for (const projectile of state.projectiles) {
      const tint = color(projectile.color)
      const x = projectile.x * w
      const y = projectile.y * h
      const angle = Math.atan2((projectile.ty - projectile.y) * h, (projectile.tx - projectile.x) * w)
      const fire = projectile.kind === 'fireball'
      const spirit = projectile.kind === 'spirit'
      if (!fire && !spirit) {
        sprites.get('pixel', x, y, 13, projectile.isCrit ? 3 : 2).setTint(tint).setRotation(angle)
      } else {
        const size = fire ? 20 : 14
        sprites.get('glow', x, y, size, size).setTint(tint).setAlpha(.78)
        sprites.get('spark', x, y, size * .62, size * .62).setTint(0xfff4ce)
      }
      if (quality.level > 0 && projectile.trail.length > 1) {
        const start = projectile.trail[Math.max(0, projectile.trail.length - 4)]
        shapes.lineStyle(fire ? 2.2 : 1, tint, .28).lineBetween(start.x * w, start.y * h, x, y)
      }
    }
    for (const wave of state.piercingWaves) {
      this.arc(wave.x * w, wave.y * h, 18, wave.ang - .85, wave.ang + .85,
        color(wave.color), Math.min(.72, wave.life / wave.maxLife), 3.0)
    }
    const sweep = state.dragonSweep
    if (sweep) {
      const stride = quality.level === 0 ? 3 : 2
      for (let i = 0; i < sweep.trail.length; i += stride) {
        const position = sweep.trail[i]
        const size = 14 + i / sweep.trail.length * 26
        sprites.get('glow', position.x * w, position.y * h, size, size)
          .setTint(i % 4 === 0 ? 0x3de0a8 : 0xf5c969).setAlpha(.36)
      }
      sprites.get('spark', sweep.x * w, sweep.y * h, 34, 34).setTint(0xeaffee)
    }
    for (const strike of state.skyStrikes) {
      if (strike.delay > 0) continue
      const progress = strike.t / strike.dur
      const x = strike.tx * w
      const y = strike.ty * h
      const tint = color(strike.color)
      shapes.lineStyle(1.4, tint, Math.max(0, .85 - progress))
        .strokeEllipse(x, y, h * strike.splash * 1.45, h * strike.splash * .68)
      for (const offset of strike.offsets.slice(0, quality.level === 0 ? 2 : 5)) {
        const phase = (progress - offset.lag) / .62
        if (phase <= 0 || phase > 1.15) continue
        const tipX = x + offset.ox * w
        const tipY = y + offset.oy * h - h * .18 * Math.max(0, 1 - phase)
        shapes.lineStyle(2, 0xfff4cd, .65).lineBetween(tipX, tipY - 20, tipX, tipY)
        shapes.lineStyle(1.8, tint, .58).lineBetween(tipX - 4, tipY - 15, tipX + 4, tipY - 15)
      }
    }
    for (const fx of state.effects) {
      const x = fx.x * w
      const y = fx.y * h
      const fade = Phaser.Math.Clamp(fx.life / fx.maxLife, 0, 1)
      const progress = 1 - fade
      const radius = fx.r * h * (.36 + progress * .58)
      const tint = color(fx.color)
      if (fx.kind === 'thunder' || fx.kind === 'bolt') {
        const endX = (fx.extra?.tx ?? fx.x) * w
        const endY = (fx.extra?.ty ?? fx.y) * h
        const startY = fx.kind === 'thunder' ? Math.max(0, y - h * .28) : y
        const startX = fx.kind === 'thunder' ? x + 10 : x
        shapes.lineStyle(1 + fade * 2.2, 0xd8fbff, fade * .9).beginPath()
          .moveTo(startX, startY)
          .lineTo((startX + endX) * .5 + Math.sin(fade * 25) * 10, (startY + endY) * .5)
          .lineTo(endX, endY).strokePath()
      }
      if (fx.kind === 'slash_arc') {
        const angle = fx.extra?.dir === -1 ? Math.PI : 0
        this.arc(x, y - 5, radius * 1.15, angle - .9,
          angle + .55, tint, fade * .85, 3.0)
      } else if (fx.kind === 'cast_sigil') {
        shapes.lineStyle(1.6, tint, fade * .72).strokeEllipse(x, y + 4, radius * 1.8, radius * .78)
        shapes.lineStyle(1, tint, fade * .55).strokeTriangle(
          x, y - radius * .2, x - radius * .52, y + radius * .22, x + radius * .52, y + radius * .22)
      } else if (fx.kind !== 'bolt') {
        if (fx.kind === 'burst' && quality.level > 0) {
          sprites.get('glow', x, y, radius * 2.2, radius * 1.6).setTint(tint).setAlpha(fade * .30)
        }
        shapes.lineStyle(1.5, tint, fade * .62).strokeCircle(x, y, radius)
      }
    }
    const stride = Math.max(1, Math.ceil(state.particles.length / quality.particleLimit))
    for (let i = 0; i < state.particles.length; i += stride) {
      const particle = state.particles[i]
      const size = particle.r * 2.6
      sprites.get('spark', particle.x * w, particle.y * h, size, size)
        .setTint(color(particle.color)).setAlpha(Math.min(.58, particle.life / particle.maxLife))
    }
    sprites.end()

    let used = 0
    for (const label of state.floatTexts) {
      if (label.numeric && !showDamageNumbers) continue
      if (label.numeric && used >= (quality.level === 0 ? 5 : 9)) continue
      let text = this.labels[used]
      if (!text) {
        text = this.scene.add.text(0, 0, '', {
          fontFamily: 'Inter, sans-serif', fontSize: '12px', fontStyle: 'bold',
          stroke: '#100c14', strokeThickness: 3,
        }).setOrigin(.5)
        this.labelLayer.add(text)
        this.labels.push(text)
      }
      used++
      const content = label.count && label.count > 1 ? `${label.text} ×${label.count}` : label.text
      text.setText(content).setColor(label.color)
        .setPosition(Phaser.Math.Clamp(label.x * w, 24, w - 24), Math.max(16, label.y * h))
        .setAlpha(Math.min(1, label.life / (label.maxLife * .5))).setVisible(true)
    }
    for (let i = used; i < this.labels.length; i++) this.labels[i].setVisible(false)
  }

  private arc(x: number, y: number, radius: number, from: number, to: number, tint: number, alpha: number, width: number) {
    this.shapes.lineStyle(width, tint, alpha).beginPath().arc(x, y, radius, from, to).strokePath()
  }
}
