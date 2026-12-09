import Phaser from 'phaser'
import type { BattleFrame, BattleSource, Point } from './frame'
import { color } from './actors'
import { DL5_ATLAS, resolveRigRole } from './rig'

export class Tactics {
  private marks: Phaser.GameObjects.Graphics
  private ghost: Phaser.GameObjects.Image
  private labels: Phaser.GameObjects.Text[] = []
  private scene: Phaser.Scene
  private layer: Phaser.GameObjects.Layer

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Layer, private source: BattleSource) {
    this.scene = scene
    this.layer = layer
    this.marks = scene.add.graphics()
    this.ghost = scene.add.image(0, 0, DL5_ATLAS, 'monk/full').setVisible(false)
    layer.add([this.marks, this.ghost])
  }

  private getLabel(idx: number): Phaser.GameObjects.Text {
    if (!this.labels[idx]) {
      const txt = this.scene.add.text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffe082',
        stroke: '#0a140e',
        strokeThickness: 3,
        backgroundColor: 'rgba(12, 24, 18, 0.78)',
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 0.5).setDepth(5)
      this.layer.add(txt)
      this.labels[idx] = txt
    }
    return this.labels[idx]
  }

  private drawDashedPath(marks: Phaser.GameObjects.Graphics, pts: Point[], w: number, h: number, tint: number, alpha: number, dashLen = 14, gapLen = 10) {
    marks.lineStyle(2.2, tint, alpha)
    for (let i = 0; i < pts.length - 1; i++) {
      const x1 = pts[i].x * w, y1 = pts[i].y * h
      const x2 = pts[i + 1].x * w, y2 = pts[i + 1].y * h
      const dx = x2 - x1, dy = y2 - y1
      const dist = Math.hypot(dx, dy)
      if (dist < 1) continue
      const ux = dx / dist, uy = dy / dist
      let d = 0
      while (d < dist) {
        const seg = Math.min(dashLen, dist - d)
        marks.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * (d + seg), y1 + uy * (d + seg))
        d += dashLen + gapLen
      }
    }
  }

  draw({ cw: w, ch: h, activePads, activeRegion, state }: BattleFrame) {
    const marks = this.marks.clear()
    this.ghost.setVisible(false)
    let labelIdx = 0

    // 1. Primary path preview between waves
    if (!state.waveActive && !state.ended) {
      marks.lineStyle(2.5, 0xf5c969, .30)
      marks.beginPath()
      activeRegion.path.forEach((point, index) => {
        if (index === 0) marks.moveTo(point.x * w, point.y * h)
        else marks.lineTo(point.x * w, point.y * h)
      })
      marks.strokePath()
    }

    // 2. Secondary route (path2) preview when active or between waves
    if (activeRegion.path2 && (!activeRegion.bridge || state.bridgeOpen || !state.waveActive)) {
      const p2Alpha = state.bridgeOpen ? 0.72 : 0.48
      this.drawDashedPath(marks, activeRegion.path2, w, h, 0xffb74d, p2Alpha, 16, 10)
    }

    // 3. Aerial shortcut route (airPath)
    const hasFlying = state.enemies.some(e => e.isFlying && e.hp > 0)
    if (activeRegion.airPath && (!state.waveActive || hasFlying)) {
      this.drawDashedPath(marks, activeRegion.airPath, w, h, 0x5ce1e6, hasFlying ? 0.85 : 0.62, 12, 10)
    }

    // 4. Temporary bridge status indicator (Regions 4 & 6)
    if (activeRegion.bridge) {
      const bx = activeRegion.bridge.x * w
      const by = activeRegion.bridge.y * h
      const open = !!state.bridgeOpen
      const bTint = open ? 0xffb74d : 0x64748b
      marks.fillStyle(bTint, open ? 0.22 : 0.12).fillCircle(bx, by, 20)
      marks.lineStyle(2, bTint, open ? 0.9 : 0.45).strokeCircle(bx, by, 20)
      const lbl = this.getLabel(labelIdx++)
      lbl.setText(open ? 'KÖPRÜ AÇIK' : 'KÖPRÜ KAPALI')
        .setColor(open ? '#ffd54f' : '#94a3b8')
        .setPosition(bx, by - 26).setVisible(true)
    }

    // 5. Destructible environmental obstacles (blocking extra ranged pads)
    const clearedSet = new Set(state.clearedObstacles || [])
    const blockedPadIds = new Set<string>()
    for (const obs of activeRegion.obstacles || []) {
      if (clearedSet.has(obs.id)) continue
      blockedPadIds.add(obs.padId)
      const ox = obs.x * w
      const oy = obs.y * h
      const pulse = 0.85 + Math.sin(state.time * 3.5) * 0.15
      const kindColor = obs.kind === 'ice' ? 0x5ce1e6 : obs.kind === 'obsidian' ? 0xff7043 : obs.kind === 'totem' ? 0xb388ff : obs.kind === 'urn' ? 0xf5c969 : 0x66bb6a
      marks.fillStyle(0x0d1b13, 0.72).fillCircle(ox, oy, 22)
      marks.fillStyle(kindColor, 0.38 * pulse).fillCircle(ox, oy, 18)
      marks.lineStyle(2.2, kindColor, 0.92).strokeCircle(ox, oy, 21)
      // Crossed pickaxe/axe glyph
      marks.lineStyle(2.2, 0xffe082, 0.9).lineBetween(ox - 7, oy - 7, ox + 7, oy + 7).lineBetween(ox - 7, oy + 7, ox + 7, oy - 7)
      const lbl = this.getLabel(labelIdx++)
      lbl.setText(`⛏ ${obs.cost}g`)
        .setColor('#ffe082')
        .setPosition(ox, oy + 26).setVisible(true)
    }

    // 6. Pads (skipping pads still blocked by an obstacle)
    const moving = state.unitDrag?.dragging ? state.units.find(unit => unit.id === state.unitDrag?.unitId) : undefined
    const card = state.draggingCard ?? state.selectedCard
    const definition = this.source.unitDefinitions[moving?.type ?? card ?? 'monk']
    for (const pad of activePads) {
      if (blockedPadIds.has(String(pad.id))) continue
      const occupant = state.units.find(unit => unit.padId === pad.id)
      if (occupant && !moving || moving?.padId === pad.id) continue
      const x = pad.x * w
      const y = pad.y * h
      if ((card || moving) && pad.kind === definition.kind) {
        const tint = occupant || pad.kind === 'melee' ? 0xf5c969 : 0x3de0a8
        marks.fillStyle(tint, .16).fillCircle(x, y, 30)
        marks.lineStyle(2, tint, .88).strokeCircle(x, y, 30)
        marks.lineStyle(1.8, 0xffffff, .85).lineBetween(x - 5, y, x + 5, y).lineBetween(x, y - 5, x, y + 5)
      } else if (!card && !moving && pad.kind === 'melee') {
        marks.lineStyle(1.5, 0xf5c969, .42).strokeCircle(x, y, 8)
      }
    }

    // Hide unused pooled labels
    for (let i = labelIdx; i < this.labels.length; i++) {
      this.labels[i].setVisible(false)
    }

    // 7. Inspected unit range & synergy links
    const inspected = state.units.find(unit => unit.id === state.inspectedUnitId)
    for (const unit of state.units) {
      if (state.equippingRelicIdx !== null && unit.relics.length < 2) {
        marks.lineStyle(2, 0x3de0a8, .85).strokeCircle(unit.x * w, unit.y * h, 36)
      }
    }
    if (inspected && state.equippingRelicIdx === null) {
      const stats = inspected.cachedStats ?? this.source.computeUnitStats(inspected)
      if (!this.source.unitDefinitions[inspected.type].globalRange) {
        this.range(inspected.x * w, inspected.y * h, stats.range * h, 0xf5c969)
      }
      for (const link of stats.links) {
        marks.lineStyle(2, color(link.color), .55)
          .lineBetween(inspected.x * w, inspected.y * h, link.to.x * w, link.to.y * h)
      }
    }

    // 8. Card / unit drag ghost
    if (state.dragPos && (state.draggingCard || moving)) {
      const snap = moving ? null : this.source.findNearestValidPad(state.dragPos.x, state.dragPos.y, definition.kind)
      const position = snap ?? state.dragPos
      const x = position.x * w
      const y = position.y * h
      if (!moving && !definition.globalRange) {
        const multiplier = activeRegion.hazard.id === 'swamp_fog' ? .92 : 1
        this.range(x, y, h * definition.range[0] * multiplier, snap ? 0x3de0a8 : 0xef5350)
      }
      const { role } = resolveRigRole(moving?.type ?? state.draggingCard ?? 'monk')
      this.ghost.setTexture(DL5_ATLAS, `${role}/full`)
        .setPosition(x, y - 10).setDisplaySize(66, 66).setAlpha(.82).setVisible(true)
    }
  }

  private range(x: number, y: number, radius: number, tint: number) {
    this.marks.fillStyle(tint, .08).fillCircle(x, y, radius)
    this.marks.lineStyle(1.6, tint, .68).strokeCircle(x, y, radius)
  }
}
