import Phaser from 'phaser'
import { ACTION_CONTACT } from '../battle-motion.mjs'

export function actorTexture(key: string) {
  const names = ['monk_1', 'archer_1', 'mage_1', 'shaman_1', 'sage_1',
    'dragon_1', 'monk_3', 'archer_3', 'mage_3', 'shaman_3',
    'sage_3', 'dragon_3', 'wolf', 'terracotta', 'imp',
    'healer', 'assassin', 'boss', 'boss_frost', 'boss_emperor']
  return `actors-${Math.floor(Math.max(0, names.indexOf(key)) / 5)}`
}

export type Motion = 'idle' | 'walk' | 'attack' | 'skill' | 'defeat'

type Joint = 'torso' | 'head' | 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg'
type Pose = Record<Joint, number> & { lift: number; lean: number }
type Point = { x: number; y: number }

const GRID = 10
const REST: Record<Joint, Point> = {
  torso: { x: .5, y: .61 },
  head: { x: .5, y: .34 },
  leftArm: { x: .34, y: .43 },
  rightArm: { x: .66, y: .43 },
  leftLeg: { x: .43, y: .64 },
  rightLeg: { x: .57, y: .64 },
}
const JOINTS = Object.keys(REST) as Joint[]
const PROFILES: Record<string, { swing: number; reach: number; cast: number; walk: number }> = {
  monk: { swing: .42, reach: .68, cast: .34, walk: .66 },
  archer: { swing: .19, reach: .55, cast: .39, walk: .76 },
  mage: { swing: .21, reach: .40, cast: .77, walk: .60 },
  shaman: { swing: .20, reach: .39, cast: .83, walk: .57 },
  sage: { swing: .18, reach: .45, cast: .92, walk: .59 },
  dragon: { swing: .55, reach: .85, cast: .72, walk: .83 },
  wolf: { swing: .24, reach: .40, cast: .22, walk: .85 },
  terracotta: { swing: .35, reach: .52, cast: .30, walk: .52 },
  imp: { swing: .25, reach: .42, cast: .70, walk: .55 },
  healer: { swing: .18, reach: .33, cast: .85, walk: .53 },
  assassin: { swing: .50, reach: .78, cast: .40, walk: .92 },
  boss: { swing: .48, reach: .72, cast: .66, walk: .52 },
  boss_frost: { swing: .39, reach: .61, cast: .86, walk: .48 },
  boss_emperor: { swing: .49, reach: .73, cast: .95, walk: .54 },
}

function smooth(value: number) { return value * value * (3 - 2 * value) }
function clamp(value: number) { return Math.max(0, Math.min(1, value)) }
function pulse(phase: number, start: number, peak: number, end: number) {
  if (phase <= start || phase >= end) return 0
  if (phase < peak) return smooth((phase - start) / (peak - start))
  return 1 - smooth((phase - peak) / (end - peak))
}

export function bonePose(name: string, motion: Motion, phase: number): Pose {
  const role = name.replace(/_\d$/, '')
  const profile = PROFILES[role] ?? PROFILES.terracotta
  const wave = Math.sin(phase * Math.PI * 2)
  const strike = pulse(phase, .20, ACTION_CONTACT, .98)
  const windup = pulse(phase, 0, .27, ACTION_CONTACT)
  const collapse = smooth(clamp(phase))
  const pose: Pose = {
    torso: .015 * wave,
    head: -.025 * wave,
    leftArm: -.035 * wave,
    rightArm: .035 * wave,
    leftLeg: 0,
    rightLeg: 0,
    lift: 0,
    lean: 0,
  }
  if (motion === 'idle') {
    pose.lift = -.005 * (1 + wave)
  } else if (motion === 'walk') {
    pose.torso = wave * .055
    pose.head = -wave * .045
    pose.leftArm = -wave * profile.walk * .42
    pose.rightArm = wave * profile.walk * .42
    pose.leftLeg = wave * profile.walk * .56
    pose.rightLeg = -wave * profile.walk * .56
    pose.lift = -.018 * Math.abs(wave)
  } else if (motion === 'attack') {
    pose.torso = -.12 * windup + .18 * strike
    pose.head = -.07 * strike
    pose.leftArm = .19 * windup - profile.swing * strike
    pose.rightArm = -.22 * windup + profile.reach * strike
    pose.leftLeg = -.16 * strike
    pose.rightLeg = .23 * strike
    pose.lean = .035 * strike
    pose.lift = -.012 * strike
    if (role === 'archer' || role === 'assassin') {
      pose.leftArm = -.48 * windup - .20 * strike
      pose.rightArm = .62 * windup + profile.reach * strike
      pose.torso = -.16 * windup + .08 * strike
      pose.lean = -.022 * windup + .016 * strike
    }
  } else if (motion === 'skill') {
    pose.torso = .07 * strike
    pose.head = -.08 * strike
    pose.leftArm = .24 * windup - profile.cast * strike
    pose.rightArm = -.31 * windup + profile.cast * strike
    pose.leftLeg = -.11 * strike
    pose.rightLeg = .11 * strike
    pose.lift = -.045 * strike
  } else if (motion === 'defeat') {
    pose.torso = .5 * collapse
    pose.head = .21 * collapse
    pose.leftArm = -.52 * collapse
    pose.rightArm = .6 * collapse
    pose.leftLeg = -.32 * collapse
    pose.rightLeg = .46 * collapse
    pose.lift = .12 * collapse
    pose.lean = .08 * collapse
  }
  return pose
}

function rotate(point: Point, pivot: Point, angle: number): Point {
  const sine = Math.sin(angle)
  const cosine = Math.cos(angle)
  const dx = point.x - pivot.x
  const dy = point.y - pivot.y
  return { x: pivot.x + dx * cosine - dy * sine, y: pivot.y + dx * sine + dy * cosine }
}

function skinPoint(point: Point, pose: Pose): Point {
  const gaussian = (x: number, y: number, scaleX: number, scaleY: number) =>
    Math.exp(-(((point.x - x) / scaleX) ** 2) - (((point.y - y) / scaleY) ** 2))
  const weights = {
    torso: .7,
    head: gaussian(.5, .25, .24, .22) * 3.2,
    leftArm: gaussian(.21, .48, .18, .29) * 3.4,
    rightArm: gaussian(.79, .48, .18, .29) * 3.4,
    leftLeg: gaussian(.36, .82, .17, .24) * 3.2,
    rightLeg: gaussian(.64, .82, .17, .24) * 3.2,
  }
  let total = 0
  let x = 0
  let y = 0
  for (const joint of JOINTS) {
    let transformed = point
    if (joint !== 'torso') transformed = rotate(transformed, REST[joint], pose[joint])
    transformed = rotate(transformed, REST.torso, pose.torso)
    const weight = weights[joint]
    x += transformed.x * weight
    y += transformed.y * weight
    total += weight
  }
  return { x: x / total + pose.lean, y: y / total + pose.lift }
}

const INDICES: number[] = []
for (let row = 0; row < GRID; row++) {
  for (let column = 0; column < GRID; column++) {
    const a = row * (GRID + 1) + column
    const b = a + 1
    const c = a + GRID + 1
    const d = c + 1
    INDICES.push(a, b, c, 0, b, d, c, 0)
  }
}

export class SkeletonPool {
  private used = 0
  private meshes: Phaser.GameObjects.Mesh2D[] = []
  private prior = 0

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}

  begin() { this.prior = this.used; this.used = 0 }

  draw(name: string, motion: Motion, phase: number, x: number, y: number,
    size: number, facing: number, depth: number, alpha = 1, flash = false, recoil = 0) {
    const texture = actorTexture(name)
    const frame = this.scene.textures.get(texture).get(name)
    let mesh = this.meshes[this.used]
    if (!mesh) {
      mesh = this.scene.add.mesh2d(0, 0, texture, new Array((GRID + 1) ** 2 * 4).fill(0), INDICES)
      mesh.buildOrderedIndices(1, true)
      this.layer.add(mesh)
      this.meshes.push(mesh)
    }
    this.used++
    if (mesh.texture.key !== texture) mesh.setTexture(texture)
    const pose = bonePose(name, motion, phase)
    const vertices = mesh.vertices
    for (let row = 0; row <= GRID; row++) {
      for (let column = 0; column <= GRID; column++) {
        const u = column / GRID
        const v = row / GRID
        const point = skinPoint({ x: u, y: v }, pose)
        const offset = (row * (GRID + 1) + column) * 4
        vertices[offset] = (point.x - .5) * size * facing
        vertices[offset + 1] = (point.y - .5) * size
        vertices[offset + 2] = Phaser.Math.Linear(frame.u0, frame.u1, u)
        vertices[offset + 3] = Phaser.Math.Linear(frame.v0, frame.v1, v)
      }
    }
    mesh.setPosition(x, y).setRotation(recoil).setDepth(depth).setAlpha(alpha).setVisible(true)
    ;(mesh as Phaser.GameObjects.Mesh2D & { tint: number }).tint = flash ? 0xffedba : 0xffffff
  }

  end() {
    for (let i = this.used; i < this.prior; i++) this.meshes[i].setVisible(false)
  }
}
