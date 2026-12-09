import Phaser from 'phaser'
import type { BattleFrame } from './frame'
import { ImagePool } from './pool'
import type { GraphicsQuality } from './quality'
import { makeLandscapeMap } from './landscape-map'
import { toScreen } from './projection'

const LIGHTS = [0xf9d284, 0xffa661, 0xb9edff, 0xff7732, 0xa293ff, 0xffefaa]
const FOGS = [0xa4cdb7, 0xff9d6d, 0xe1f8ff, 0xef8a6e, 0xc8a4fd, 0xe1e7ff]

export class Environment {
  private ground: Phaser.GameObjects.Image
  private surface: Phaser.GameObjects.Image
  private atmosphere: ImagePool
  private region = 0
  private landscapeKey = ''

  constructor(scene: Phaser.Scene, terrain: Phaser.GameObjects.Layer, ambient: Phaser.GameObjects.Layer) {
    this.ground = scene.add.image(0, 0, 'map_1').setOrigin(0)
    this.surface = scene.add.image(0, 0, 'surface-1').setOrigin(0)
    terrain.add([this.ground, this.surface])
    this.atmosphere = new ImagePool(scene, ambient)
  }

  draw(frame: BattleFrame, quality: GraphicsQuality) {
    const { cw: width, ch: height, state, activeRegion: region } = frame
    const time = state.time
    const landscape = !!frame.landscape
    const aspect = Math.max(1.1, Math.min(4, Math.round(width / height * 20) / 20))
    const key = landscape ? `${region.id}:${aspect}` : ''
    if (landscape && key !== this.landscapeKey) {
      const textures = this.ground.scene.textures
      const source = textures.get('landscape-atlas').getSourceImage() as HTMLImageElement
      const baked = makeLandscapeMap(source, frame, aspect)
      const name = `landscape-${key}`
      this.ground.setTexture(region.imgKey)
      if (this.landscapeKey) textures.remove(`landscape-${this.landscapeKey}`)
      textures.addCanvas(name, baked)
      this.ground.setTexture(name)
    } else if (!landscape && (region.id !== this.region || this.landscapeKey)) {
      this.ground.setTexture(region.imgKey)
      if (this.landscapeKey) this.ground.scene.textures.remove(`landscape-${this.landscapeKey}`)
    }
    if (region.id !== this.region) this.surface.setTexture('surface-' + region.id)
    this.region = region.id
    this.landscapeKey = key
    this.surface.setVisible(!landscape)

    this.ground.setDisplaySize(width, height)
    this.surface.setPosition(Math.sin(time * 2.2) * 1.4, Math.cos(time * 1.5) * 1.6)
      .setDisplaySize(width, height).setAlpha(.25 + Math.sin(time * 2.9) * .07)
    const pool = this.atmosphere
    pool.begin()
    const fog = FOGS[region.id - 1]
    const light = LIGHTS[region.id - 1]
    const mistAlpha = state.blizzardTimer > 0 ? .34 : region.id === 5 ? .17 : .08
    for (let i = 0; i < quality.mistCount; i++) {
      const x = width * (.5 + Math.sin(time * .21 + i * 2) * .37)
      const y = height * (.23 + i * .20 + Math.sin(time * .43 + i) * .025)
      pool.get('fog', x, y, width * 1.2, height * .36).setTint(fog).setAlpha(mistAlpha)
    }
    const exit = toScreen(region.path[region.path.length - 1], landscape)
    pool.get('glow', width * exit.x, height * exit.y, (landscape ? height : width) * .52, height * .28)
      .setTint(light).setAlpha(.23 + .04 * Math.sin(time * 2))
    const count = quality.level === 0 ? 6 : state.ambient.length
    for (let i = 0; i < count; i++) {
      const particle = state.ambient[i]
      const p = toScreen(particle, landscape)
      const edge = particle.x < .23 || particle.x > .77
      const isLeaf = edge && particle.isLeaf && (region.id === 1 || region.id === 2 || region.id === 5)
      const size = particle.r * (isLeaf ? 4 : 3)
      pool.get(isLeaf ? 'leaf' : 'spark', p.x * width, p.y * height, size, size)
        .setTint(Phaser.Display.Color.HexStringToColor(isLeaf ? region.leafCol : region.ambientCol).color)
        .setAlpha(edge ? .49 : .24).setRotation(time * .7 + i)
    }
    pool.end()
  }
}
