// Runtime sprite atlases derived from the game's existing transparent art.
const FRAME_COUNT=6, SIZE=160, BORDER=8;
export function frameIndex(time,rate=8,id=0){return ((Math.floor(time*rate+id)%FRAME_COUNT)+FRAME_COUNT)%FRAME_COUNT;}
export function poseFrame(progress){return Math.max(0,Math.min(FRAME_COUNT-1,Math.floor(progress*FRAME_COUNT)));}
export function createSpriteAnimator(makeCanvas=typeof OffscreenCanvas==='function'?((w,h)=>new OffscreenCanvas(w,h)):null){
 const cache=new WeakMap();
 function atlas(image,pose){
  if(!makeCanvas||!image?.naturalWidth||!image.naturalHeight)return null;
  let poses=cache.get(image);if(!poses){poses=new Map();cache.set(image,poses);}
  if(poses.has(pose))return poses.get(pose);
  try{
   const sheet=makeCanvas(SIZE*FRAME_COUNT,SIZE),c=sheet.getContext('2d');
   if(!c||!c.drawImage)return null;
   const w=image.naturalWidth,h=image.naturalHeight,inner=SIZE-2*BORDER;
   for(let frame=0;frame<FRAME_COUNT;frame++){
    const a=frame/FRAME_COUNT*Math.PI*2;
    const p=frame/(FRAME_COUNT-1),attack=Math.sin(p*Math.PI);
    for(let row=0;row<12;row++){
     const y=row/12,next=(row+1)/12,lower=Math.pow(y,2);
     const dx=pose==='walk'?Math.sin(a+y*3.6)*lower*4.5:pose==='attack'?attack*(1-y)*5:Math.sin(a)*Math.sin(y*Math.PI)*1.5;
     const srcY=Math.floor(y*h),end=Math.min(h,Math.ceil(next*h)+1);
     const destY=BORDER+y*inner,destH=(end-srcY)/h*inner;
     c.drawImage(image,0,srcY,w,end-srcY,frame*SIZE+BORDER+dx,destY,inner,destH);
    }
   }
   poses.set(pose,sheet);return sheet;
  }catch(_){poses.set(pose,null);return null;}
 }
 return {draw(ctx,image,pose,frame,size){
  const sheet=atlas(image,pose);
  if(sheet){const scale=size/(SIZE-2*BORDER);ctx.drawImage(sheet,frame*SIZE,0,SIZE,SIZE,-SIZE*scale/2,-SIZE*scale/2,SIZE*scale,SIZE*scale);}
  else ctx.drawImage(image,-size/2,-size/2,size,size);
 }};
}
// Small visual lane displacement; gameplay positions, hit boxes and targeting stay unchanged.
export function enemyVisualOffset(enemy,path,width,height){
 if(enemy.isBoss||enemy.isFlying||enemy.blockedBy)return {x:0,y:0};
 const a=path[Math.max(0,enemy.wp-1)],b=path[enemy.wp];if(!a||!b)return {x:0,y:0};
 const dx=(b.x-a.x)*width,dy=(b.y-a.y)*height,len=Math.hypot(dx,dy);
 if(len<.001)return {x:0,y:0};
 const lane=((enemy.id%3)-1)*Math.min(5,width*.014);
 return {x:-dy/len*lane,y:dx/len*lane};
}
