import Phaser from 'phaser'
import { Actors } from './actors'
import { Effects } from './effects'
import { Environment } from './environment'
import type { BattleSource } from './frame'
import { ATLAS } from './pool'
import { GraphicsQuality } from './quality'
import { Tactics } from './tactics'

export const WORLD_W = 1600
export const WORLD_H = 900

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
      this.load.image(key, `assets/v10/map-detail-${i}.webp`)
      this.load.image(`surface-${i}`, `assets/v10/surface-${i}.webp`)
    }
    this.load.atlas(ATLAS, 'assets/v10/battle.webp', 'assets/v10/battle.json')
    this.load.atlas('dl5-rig', 'assets/v18/dl5-rig.webp', 'assets/v18/dl5-rig.json')
    // V19: Unused V10 actors-0..3 atlases omitted to reduce VRAM and startup decode.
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
    canvas.dataset.animation = 'dl5-isometric-rig-v19'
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
    this.quality.setPreference(frame.gfxQuality ?? 'auto')
    if (frame.state.waveActive && !frame.state.paused) this.quality.observe(delta)
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.max(1, Math.round(frame.cw * pixelRatio))
    const height = Math.max(1, Math.round(frame.ch * pixelRatio))
    if (width !== this.scale.width || height !== this.scale.height) {
      this.scale.resize(width, height)
      this.game.canvas.style.width = `${frame.cw}px`
      this.game.canvas.style.height = `${frame.ch}px`
    }

    const baseZoom = Math.min(width / WORLD_W, height / WORLD_H)
    const userZoom = frame.camera?.zoom ?? 1
    const panX = frame.camera?.panX ?? 0
    const panY = frame.camera?.panY ?? 0
    const cam = this.cameras.main
    cam.setZoom(baseZoom * userZoom)
    let shakeX = 0, shakeY = 0
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!reduceMotion && (frame.state.shakeTime ?? 0) > 0 && (frame.state.shakeMag ?? 0) > 0) {
      const mag = Math.min(10, frame.state.shakeMag ?? 0) * Math.min(1, (frame.state.shakeTime ?? 0) * 4)
      shakeX = Math.sin(time * 0.085) * mag
      shakeY = Math.cos(time * 0.115) * mag * 0.75
    }
    cam.centerOn(WORLD_W * 0.5 + panX + shakeX, WORLD_H * 0.5 + panY + shakeY)

    const worldFrame = { ...frame, cw: WORLD_W, ch: WORLD_H }
    this.environment.draw(worldFrame, this.quality)
    this.tactics.draw(worldFrame)
    this.effects.draw(worldFrame, this.quality)
    this.actors.draw(worldFrame)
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
    width: Math.max(1, parent.clientWidth),
    height: Math.max(1, parent.clientHeight),
    backgroundColor: '#091311',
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
