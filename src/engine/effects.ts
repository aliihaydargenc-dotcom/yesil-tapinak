import Phaser from 'phaser'
import type { BattleFrame } from './frame'
import type { GraphicsQuality } from './quality'
import { color } from './actors'
import { ImagePool } from './pool'
import { toScreen, unitBasis } from './projection'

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

  draw({ cw: w, ch: h, state, landscape = false }: BattleFrame, quality: GraphicsQuality) {
    const basis = unitBasis(w,h,landscape)
    const sx = (p:{x:number;y:number}) => toScreen(p,landscape).x*w
    const sy = (p:{x:number;y:number}) => toScreen(p,landscape).y*h
    const shapes = this.shapes.clear()
    const sprites = this.sprites
    sprites.begin()
    for (const lava of state.lavaZones) {
      const diameter = lava.r * basis * 2.4
      sprites.get('glow', sx(lava), sy(lava), diameter, diameter * .75)
        .setTint(0xff6225).setAlpha(.63)
    }
    for (const projectile of state.projectiles) {
      const tint = color(projectile.color)
      const x = sx(projectile)
      const y = sy(projectile)
      const angle = Math.atan2(sy({x:projectile.tx,y:projectile.ty}) - y, sx({x:projectile.tx,y:projectile.ty}) - x)
      const fire = projectile.kind === 'fireball'
      const spirit = projectile.kind === 'spirit'
      if (!fire && !spirit) {
        sprites.get('pixel', x, y, 14, projectile.isCrit ? 3 : 2).setTint(tint).setRotation(angle)
      } else {
        const size = fire ? 26 : 17
        if (fire) sprites.get(`fireball/${Math.floor(state.time * 15) % 4}`, x, y, size * 1.7, size * 1.7).setRotation(angle + Math.PI)
        else sprites.get('glow', x, y, size, size).setTint(tint)
      }
      if (quality.level > 0 && projectile.trail.length > 1) {
        const start = projectile.trail[Math.max(0, projectile.trail.length - 4)]
        shapes.lineStyle(fire ? 3 : 1, tint, .32).lineBetween(sx(start), sy(start), x, y)
      }
    }
    for (const wave of state.piercingWaves) {
      this.arc(sx(wave), sy(wave), 19, wave.ang - (landscape ? Math.PI/2 : 0) - .92, wave.ang - (landscape ? Math.PI/2 : 0) + .92,
        color(wave.color), Math.min(.82, wave.life / wave.maxLife), 3.8)
    }
    const sweep = state.dragonSweep
    if (sweep) {
      const stride = quality.level === 0 ? 3 : 2
      for (let i = 0; i < sweep.trail.length; i += stride) {
        const position = sweep.trail[i]
        const size = 14 + i / sweep.trail.length * 31
        sprites.get('glow', sx(position), sy(position), size, size)
          .setTint(i % 4 === 0 ? 0x3de0a8 : 0xf5c969).setAlpha(.62)
      }
      sprites.get('spark', sx(sweep), sy(sweep), 38, 38).setTint(0xeaffee)
    }
    for (const strike of state.skyStrikes) {
      if (strike.delay > 0) continue
      const progress = strike.t / strike.dur
      const x = sx({x:strike.tx,y:strike.ty})
      const y = sy({x:strike.tx,y:strike.ty})
      const tint = color(strike.color)
      shapes.lineStyle(1.6, tint, Math.max(0, 1 - progress))
        .strokeEllipse(x, y, basis * strike.splash * 1.8, basis * strike.splash * .8)
      for (const offset of strike.offsets.slice(0, quality.level === 0 ? 2 : 5)) {
        const phase = (progress - offset.lag) / .62
        if (phase <= 0 || phase > 1.15) continue
        const tipX = x + (landscape ? offset.oy : offset.ox) * w
        const tipY = y + (landscape ? -offset.ox : offset.oy) * h - h * .25 * Math.max(0, 1 - phase)
        shapes.lineStyle(2.2, 0xfff4cd, .9).lineBetween(tipX, tipY - 22, tipX, tipY)
        shapes.lineStyle(2, tint, .8).lineBetween(tipX - 5, tipY - 17, tipX + 5, tipY - 17)
      }
    }
    for (const fx of state.effects) {
      const x = sx(fx)
      const y = sy(fx)
      const fade = Phaser.Math.Clamp(fx.life / fx.maxLife, 0, 1)
      const progress = 1 - fade
      const radius = fx.r * basis * (.38 + progress * .62)
      const tint = color(fx.color)
      if (fx.kind === 'thunder' || fx.kind === 'bolt') {
        sprites.get(`lightning/${Math.min(5, Math.floor(progress * 6))}`, sx({x:fx.extra?.tx ?? fx.x,y:fx.extra?.ty ?? fx.y}), sy({x:fx.extra?.tx ?? fx.x,y:fx.extra?.ty ?? fx.y}) - 10, basis * .19, basis * .19).setAlpha(fade)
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
      sprites.get('spark', sx(particle), sy(particle), size, size)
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
        .setPosition(Phaser.Math.Clamp(sx(label), 20, w - 20), Math.max(13, sy(label)))
        .setAlpha(Math.min(1, label.life / (label.maxLife * .5))).setVisible(true)
    }
    for (let i = used; i < this.labels.length; i++) this.labels[i].setVisible(false)
  }

  private arc(x: number, y: number, radius: number, from: number, to: number, tint: number, alpha: number, width: number) {
    this.shapes.lineStyle(width, tint, alpha).beginPath().arc(x, y, radius, from, to).strokePath()
  }
}
