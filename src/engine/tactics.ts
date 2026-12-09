import Phaser from 'phaser'
import type { BattleFrame, BattleSource } from './frame'
import { actorTexture, color } from './actors'

export class Tactics {
  private marks: Phaser.GameObjects.Graphics
  private ghost: Phaser.GameObjects.Image

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, private source: BattleSource) {
    this.marks = scene.add.graphics()
    this.ghost = scene.add.image(0, 0, actorTexture('monk_1'), 'monk_1').setVisible(false)
    layer.add([this.marks, this.ghost])
  }

  draw({ cw: w, ch: h, activePads, activeRegion, state }: BattleFrame) {
    const marks = this.marks.clear()
    this.ghost.setVisible(false)
    if (!state.waveActive && !state.ended) {
      marks.lineStyle(2, 0xf5c969, .31)
      marks.beginPath()
      activeRegion.path.forEach((point, index) => {
        if (index === 0) marks.moveTo(point.x * w, point.y * h)
        else marks.lineTo(point.x * w, point.y * h)
      })
      marks.strokePath()
    }
    const moving = state.unitDrag?.dragging ? state.units.find(unit => unit.id === state.unitDrag?.unitId) : undefined
    const card = state.draggingCard ?? state.selectedCard
    const definition = this.source.unitDefinitions[moving?.type ?? card ?? 'monk']
    for (const pad of activePads) {
      const occupant = state.units.find(unit => unit.padId === pad.id)
      if (occupant && !moving || moving?.padId === pad.id) continue
      const x = pad.x * w
      const y = pad.y * h
      if ((card || moving) && pad.kind === definition.kind) {
        const tint = occupant || pad.kind === 'melee' ? 0xf5c969 : 0x3de0a8
        marks.fillStyle(tint, .17).fillCircle(x, y, w * .052)
        marks.lineStyle(2, tint, .88).strokeCircle(x, y, w * .052)
        marks.lineStyle(1.5, 0xffffff, .85).lineBetween(x - 4, y, x + 4, y).lineBetween(x, y - 4, x, y + 4)
      } else if (!card && !moving && pad.kind === 'melee') {
        marks.lineStyle(1.2, 0xf5c969, .38).strokeCircle(x, y, 6)
      }
    }

    const inspected = state.units.find(unit => unit.id === state.inspectedUnitId)
    for (const unit of state.units) {
      if (state.equippingRelicIdx !== null && unit.relics.length < 2) {
        marks.lineStyle(2, 0x3de0a8, .85).strokeCircle(unit.x * w, unit.y * h, w * .068)
      }
    }
    if (inspected && state.equippingRelicIdx === null) {
      const stats = inspected.cachedStats ?? this.source.computeUnitStats(inspected)
      if (!this.source.unitDefinitions[inspected.type].globalRange) {
        this.range(inspected.x * w, inspected.y * h, stats.range * w, 0xf5c969)
      }
      for (const link of stats.links) {
        marks.lineStyle(2, color(link.color), .52)
          .lineBetween(inspected.x * w, inspected.y * h, link.to.x * w, link.to.y * h)
      }
    }

    if (state.dragPos && (state.draggingCard || moving)) {
      const snap = moving ? null : this.source.findNearestValidPad(state.dragPos.x, state.dragPos.y, definition.kind)
      const position = snap ?? state.dragPos
      const x = position.x * w
      const y = position.y * h
      if (!moving && !definition.globalRange) {
        const multiplier = activeRegion.hazard.id === 'swamp_fog' ? .92 : 1
        this.range(x, y, w * definition.range[0] * multiplier, snap ? 0x3de0a8 : 0xef5350)
      }
      const actor = `${moving?.type ?? state.draggingCard}_${moving?.level === 3 ? 3 : 1}`
      this.ghost.setTexture(actorTexture(actor), actor)
        .setPosition(x, y - w * .076).setDisplaySize(w * .19, w * .19).setAlpha(.8).setVisible(true)
    }
  }

  private range(x: number, y: number, radius: number, tint: number) {
    this.marks.fillStyle(tint, .08).fillCircle(x, y, radius)
    this.marks.lineStyle(1.5, tint, .67).strokeCircle(x, y, radius)
  }
}
