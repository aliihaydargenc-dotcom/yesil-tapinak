import type { BattleFrame, Point } from './frame'
import { toScreen } from './projection'
import { LANDSCAPE_TILES, LANDSCAPE_TILE_SCALE } from './landscape-tiles'

type Tile = { x: number; y: number; w: number; h: number; ox: number; oy: number }
const tiles: Record<number, Tile> = LANDSCAPE_TILES

// Baked once per region/aspect. Original tile orientation is retained, including trees and shrine.
export function makeLandscapeMap(source: CanvasImageSource, frame: BattleFrame, aspect: number) {
  const width = 1400, height = Math.round(width / aspect)
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = height
  const ctx = canvas.getContext('2d')!
  const paint = document.createElement('canvas')
  paint.width = width; paint.height = height
  const road = paint.getContext('2d')!
  const region = frame.activeRegion
  let seed = 61723 + region.id
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const choose = (a: number[]) => a[Math.floor(rand() * a.length)]
  const stamp = (c: CanvasRenderingContext2D, id: number, x: number, y: number, scale: number) => {
    const t = tiles[id], s = scale / LANDSCAPE_TILE_SCALE
    c.drawImage(source, t.x, t.y, t.w, t.h, x - t.ox * s, y - t.oy * s, t.w * s, t.h * s)
  }
  const pos = (p: Point): Point => { const q = toScreen(p, true); return { x: q.x * width, y: q.y * height } }
  const path = region.path.map(pos), pads = frame.activePads.filter(p=>p.kind==='ranged').map(pos)
  const scale = .65, tw = 192 * scale, th = 96 * scale
  ctx.fillStyle = '#243b2a'; ctx.fillRect(0,0,width,height)
  for(let row=-2;row<height/(th/2)+3;row++) for(let col=-2;col<width/tw+3;col++){
    const x=col*tw+(row%2)*tw/2,y=row*th/2
    stamp(ctx,choose([16,17,18,19]),x,y,scale)
    stamp(road,choose([32,33,34,35]),x,y,scale)
  }
  // Mask actual paving tiles to the live route, never stretch or rotate portrait art.
  road.globalCompositeOperation='destination-in'
  road.strokeStyle='#fff';road.lineWidth=Math.max(33,height*.075)
  road.lineCap='round';road.lineJoin='round';road.beginPath()
  path.forEach((p,i)=>i?road.lineTo(p.x,p.y):road.moveTo(p.x,p.y));road.stroke()
  ctx.drawImage(paint,0,0)
  // Subtle region grading. First region is the landscape art reference slice.
  const hues=['#e9e4b3','#d69b68','#c6e8ff','#ce765a','#9985b7','#e8d4a1']
  ctx.globalAlpha=.12;ctx.fillStyle=hues[region.id-1]??hues[0];ctx.fillRect(0,0,width,height);ctx.globalAlpha=1
  const segmentDistance=(p:Point,a:Point,b:Point)=>{
    const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)
  }
  const clear=(p:Point,r:number)=>path.slice(1).every((b,i)=>segmentDistance(p,path[i],b)>r)&&pads.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>r)
  const decorations: {id:number;x:number;y:number;s:number}[]=[]
  for(let i=0;i<160;i++){
    const x=rand()*width,y=rand()*height,edge=y<height*.14||y>height*.88
    const id=choose(edge?[248,249,252,254]:[112,116,128,129])
    const s=edge?.34:.38,t=tiles[id],factor=s/LANDSCAPE_TILE_SCALE
    // Exclude any tile footprint intersecting protected path/pad circles.
    const anchor={x,y}
    if(!clear(anchor,edge?90:55))continue
    const l=x-t.ox*factor,r=l+t.w*factor,top=y-t.oy*factor,bot=top+t.h*factor
    if(pads.some(p=>p.x>l-40&&p.x<r+40&&p.y>top-55&&p.y<bot+30))continue
    if(path.slice(1).some((b,j)=>{const a=path[j];return Array.from({length:13},(_,k)=>k/12).some(k=>{const px=a.x+(b.x-a.x)*k,py=a.y+(b.y-a.y)*k;return px>l-35&&px<r+35&&py>top-35&&py<bot+35})}))continue
    decorations.push({id,x,y,s})
  }
  for(const p of pads) stamp(ctx,264,p.x,p.y,.22)
  for(const d of decorations.sort((a,b)=>a.y-b.y)) stamp(ctx,d.id,d.x,d.y,d.s)
  const start=path[0],end=path[path.length-1]
  stamp(ctx,265,start.x,start.y,.30);stamp(ctx,265,end.x,end.y,.34)
  // Place the upright shrine beyond the exit, not on top of the last combat positions.
  const shrine=tiles[296],s=Math.min(.60,height*.30/shrine.h)
  const sw=shrine.w*s,sh=shrine.h*s
  const sx=Math.min(width-sw-8,Math.max(end.x+20,width-sw-28)),sy=Math.max(4,Math.min(height-sh-6,end.y-sh*.68))
  ctx.drawImage(source,shrine.x,shrine.y,shrine.w,shrine.h,sx,sy,sw,sh)
  return canvas
}
