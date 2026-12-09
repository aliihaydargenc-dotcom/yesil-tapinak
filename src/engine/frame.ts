export interface Point {
  x: number
  y: number
}

export type UnitType = 'monk' | 'archer' | 'mage' | 'shaman' | 'sage' | 'dragon'
export type PadKind = 'melee' | 'ranged'

export interface Pad extends Point {
  id: string | number
  kind: PadKind
}

export interface ObstacleDef extends Point {
  id: string
  padId: string
  cost: number
  kind: string
  label: string
}

export interface BridgeDef extends Point {
  label: string
}

export interface UnitDefinition {
  kind: PadKind
  color: string
  range: number[]
  globalRange?: boolean
}

export interface UnitView extends Point {
  id: number
  type: UnitType
  level: number
  padId: Pad['id']
  facing: number
  animT: number
  animDur: number
  respawnTimer: number
  hp: number
  maxHp: number
  ascend: number
  evolveGlow: number
  relics: { color: string }[]
  cachedStats?: UnitStats
}

export interface UnitStats {
  range: number
  links: { to: UnitView; color: string }[]
}

export interface EnemyView extends Point {
  id: number
  img: string
  type: string
  size: number
  facing: number
  hp: number
  maxHp: number
  isBoss: boolean
  isFlying: boolean
  isHealer: boolean
  mutated: boolean
  wardCharges: number
  magicResist: number
  bossTelegraph: number
  stunTimer: number
  slowTimer: number
  burnTimer: number
  antiHealTimer: number
  hitFlash: number
  lane?: number
  skillAt?: number
  attackAt?: number
  blockedBy: unknown
  _deadAwarded: boolean
}

export interface BattleState {
  time: number
  started: boolean
  paused: boolean
  ended: boolean
  waveActive: boolean
  wave: number
  selectedCard: UnitType | null
  draggingCard: UnitType | null
  dragPos: Point | null
  unitDrag: { unitId: number; dragging: boolean } | null
  inspectedUnitId: number | null
  equippingRelicIdx: number | null
  thunderAim: boolean
  blizzardTimer: number
  bridgeOpen?: boolean
  clearedObstacles?: string[]
  shakeTime?: number
  shakeMag?: number
  units: UnitView[]
  enemies: EnemyView[]
  defeated: (EnemyView & { defeatedAt: number })[]
  lavaZones: (Point & { r: number })[]
  ambient: (Point & { r: number; isLeaf: boolean })[]
  effects: (Point & { kind: string; r: number; color: string; life: number; maxLife: number;
    extra?: { dir?: number; tx?: number; ty?: number } })[]
  particles: (Point & { r: number; color: string; life: number; maxLife: number })[]
  projectiles: (Point & { kind: string; color: string; tx: number; ty: number; trail: Point[]; isCrit: boolean })[]
  piercingWaves: (Point & { ang: number; color: string; life: number; maxLife: number })[]
  skyStrikes: { tx: number; ty: number; splash: number; color: string; delay: number; t: number; dur: number;
    offsets: { ox: number; oy: number; lag: number }[] }[]
  dragonSweep: (Point & { trail: Point[] }) | null
  floatTexts: (Point & { text: string; count?: number; color: string; life: number; maxLife: number; numeric: boolean })[]
}

export interface CameraView {
  zoom: number
  panX: number
  panY: number
}

export interface BattleFrame {
  cw: number
  ch: number
  state: BattleState
  camera?: CameraView
  showDamageNumbers?: boolean
  gfxQuality?: 'auto' | 'low' | 'medium' | 'high'
  activeRegion: {
    id: number
    imgKey: string
    path: Point[]
    path2?: Point[]
    airPath?: Point[]
    bridge?: BridgeDef
    obstacles?: ObstacleDef[]
    hazard: { id: string }
    ambientCol: string
    leafCol: string
  }
  activePads: Pad[]
}

export interface BattleSource {
  advance: (time: number) => void
  getFrame: () => BattleFrame
  unitDefinitions: Record<UnitType, UnitDefinition>
  computeUnitStats: (unit: UnitView) => UnitStats
  findNearestValidPad: (x: number, y: number, kind: PadKind) => Pad | null
}
