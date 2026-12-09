import type { Point } from './frame'

// Rotate world coordinates, not sprite pixels. Existing path and save IDs stay intact.
export function toScreen(p: Point, landscape: boolean): Point {
  return landscape ? { x: p.y, y: 1 - p.x } : p
}
export function toWorld(p: Point, landscape: boolean): Point {
  return landscape ? { x: 1 - p.y, y: p.x } : p
}
export function unitBasis(w: number, h: number, landscape: boolean) {
  return landscape ? h : w
}
