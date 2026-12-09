import Phaser from 'phaser'
import { Actors } from './actors'
import { Effects } from './effects'
import { Environment } from './environment'
import type { BattleSource } from './frame'
import { ATLAS } from './pool'
import { GraphicsQuality } from './quality'
import { Tactics } from './tactics'
import { LANDSCAPE_ATLAS } from './landscape-tiles'

class BattleScene extends Phaser.Scene {
  private environment!: Environment
  private tactics!: Tactics
  private actors!: Actors
  private effects!: Effects
  private quality = new GraphicsQuality()
  private lastWallTime?: number
  private lastRegion = 0

  constructor(private source: BattleSource) { super('battle') }

  preload() {
    for (let i = 1; i <= 6; i++) {
      const key = `map_${i}`
      this.load.image(key, `assets/v11/map-detail-${i}.webp`)
      this.load.image(`surface-${i}`, `assets/v11/surface-${i}.webp`)
    }
    this.load.image('landscape-atlas', LANDSCAPE_ATLAS)
    this.load.atlas(ATLAS, 'assets/v11/battle.webp', 'assets/v11/battle.json')
    for (let group = 0; group < 4; group++) {
      this.load.atlas(`actors-${group}`, `assets/v11/actors-${group}.webp`, `assets/v11/actors-${group}.json`)
    }
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.game.canvas.dataset.loadError = String(file.key)
    })
  }

  create() {
    const canvas = this.game.canvas
    if (canvas.dataset.loadError) return
    const terrain = this.add.layer()
    const ambient = this.add.layer()
    const tactics = this.add.layer()
    const shadows = this.add.layer()
    const effects = this.add.layer()
    const actors = this.add.layer()
    const labels = this.add.layer()
    const status = this.add.layer()
    this.environment = new Environment(this, terrain, ambient)
    this.tactics = new Tactics(this, tactics, this.source)
    this.effects = new Effects(this, effects, labels)
    this.actors = new Actors(this, actors, shadows, status)
    canvas.dataset.renderer = this.game.renderer.type === Phaser.WEBGL ? 'webgl' : 'canvas'
    canvas.dataset.animation = 'sprite-frames'
    canvas.dataset.phaser = Phaser.VERSION
  }

  update(time: number) {
    if (!this.environment || document.hidden) {
      this.lastWallTime = undefined
      return
    }
    this.source.advance(time)
    const frame = this.source.getFrame()
    const delta = time - (this.lastWallTime ?? time)
    this.lastWallTime = time
    if (frame.state.waveActive && !frame.state.paused) this.quality.observe(delta)
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.max(1, Math.round(frame.cw * pixelRatio))
    const height = Math.max(1, Math.round(frame.ch * pixelRatio))
    if (width !== this.scale.width || height !== this.scale.height) {
      this.scale.resize(width, height)
      this.game.canvas.style.width = `${frame.cw}px`
      this.game.canvas.style.height = `${frame.ch}px`
      this.cameras.main.setOrigin(0, 0).setZoom(width / frame.cw, height / frame.ch)
    }
    this.environment.draw(frame, this.quality)
    this.tactics.draw(frame)
    this.effects.draw(frame, this.quality)
    this.actors.draw(frame)
    const canvas = this.game.canvas
    if (this.lastRegion !== frame.activeRegion.id) {
      this.lastRegion = frame.activeRegion.id
      canvas.dataset.region = String(this.lastRegion)
    }
    const quality = String(this.quality.level)
    if (canvas.dataset.quality !== quality) canvas.dataset.quality = quality
  }
}

export function startBattle(parent: HTMLElement, source: BattleSource) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    backgroundColor: '#101d1a',
    scale: { mode: Phaser.Scale.NONE },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    audio: { noAudio: true },
    render: { antialias: true, antialiasGL: true },
    disableContextMenu: true,
    scene: new BattleScene(source),
    callbacks: {
      postBoot(game) {
        game.canvas.id = 'game-canvas'
        game.canvas.setAttribute('aria-label', 'Savaş alanı')
      },
    },
  })
}
