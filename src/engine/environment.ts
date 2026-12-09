import Phaser from 'phaser'
import type { BattleFrame } from './frame'
import { ImagePool } from './pool'
import type { GraphicsQuality } from './quality'

const LIGHTS = [0xf9d284, 0xffa661, 0xb9edff, 0xff7732, 0xa293ff, 0xffefaa]
const FOGS = [0xa4cdb7, 0xff9d6d, 0xe1f8ff, 0xef8a6e, 0xc8a4fd, 0xe1e7ff]

export class Environment {
  private ground: Phaser.GameObjects.Image
  private surface: Phaser.GameObjects.Image
  private atmosphere: ImagePool
  private region = 0

  constructor(scene: Phaser.Scene, terrain: Phaser.GameObjects.Layer, ambient: Phaser.GameObjects.Layer) {
    this.ground = scene.add.image(0, 0, 'map_1').setOrigin(0)
    this.surface = scene.add.image(0, 0, 'surface-1').setOrigin(0)
    terrain.add([this.ground, this.surface])
    this.atmosphere = new ImagePool(scene, ambient)
  }

  draw(frame: BattleFrame, quality: GraphicsQuality) {
    const { cw: width, ch: height, state, activeRegion: region } = frame
    const time = state.time
    if (region.id !== this.region) {
      this.region = region.id
      this.ground.setTexture(region.imgKey)
      this.surface.setTexture('surface-' + region.id)
    }

    this.ground.setDisplaySize(width, height)
    this.surface.setPosition(Math.sin(time * 2.1) * 1.8, Math.cos(time * 1.6) * 1.4)
      .setDisplaySize(width, height).setAlpha(.26 + Math.sin(time * 2.8) * .06)
    const pool = this.atmosphere
    pool.begin()
    const fog = FOGS[region.id - 1]
    const light = LIGHTS[region.id - 1]
    const mistAlpha = state.blizzardTimer > 0 ? .28 : region.id === 5 ? .13 : .06
    for (let i = 0; i < quality.mistCount; i++) {
      const x = width * (.5 + Math.sin(time * .18 + i * 2) * .35)
      const y = height * (.24 + i * .22 + Math.sin(time * .38 + i) * .03)
      pool.get('fog', x, y, width * .65, height * .32).setTint(fog).setAlpha(mistAlpha)
    }
    pool.get('glow', width * .91, height * .43, width * .24, height * .36)
      .setTint(light).setAlpha(.20 + .04 * Math.sin(time * 2))
    const count = quality.level === 0 ? 6 : state.ambient.length
    for (let i = 0; i < count; i++) {
      const particle = state.ambient[i]
      const edge = particle.y < .18 || particle.y > .82
      const isLeaf = edge && particle.isLeaf && (region.id === 1 || region.id === 2 || region.id === 5)
      const size = particle.r * (isLeaf ? 4.2 : 3.2)
      pool.get(isLeaf ? 'leaf' : 'spark', particle.x * width, particle.y * height, size, size)
        .setTint(Phaser.Display.Color.HexStringToColor(isLeaf ? region.leafCol : region.ambientCol).color)
        .setAlpha(edge ? .48 : .22).setRotation(time * .7 + i)
    }
    pool.end()
  }
}
