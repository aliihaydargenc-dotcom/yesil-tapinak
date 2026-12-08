// Coordinates are authored against the original first-region map (assets/07.webp).
const WATER=[
 {clip:[[0,.638],[.11,.607],[.18,.58],[.26,.545],[.35,.535],[.45,.505],[.54,.485],[.57,.525],[.49,.56],[.37,.572],[.26,.601],[.17,.622],[.10,.665],[0,.695]],line:[[.02,.667],[.16,.617],[.28,.569],[.43,.545],[.52,.518]]},
 {clip:[[.633,.452],[.70,.411],[.79,.379],[.84,.338],[1,.294],[1,.344],[.90,.367],[.82,.409],[.73,.446],[.665,.479]],line:[[.65,.455],[.76,.414],[.84,.37],[.99,.32]]}
];
const LIGHTS=[[.348,.239],[.708,.160],[.235,.515],[.855,.508],[.383,.923],[.575,.916],[.5,.912]];
export function drawLivingMap(ctx,region,width,height,time,gpuActive){
 if(region.id!==1)return;
 // Canvas path is a bounded fallback; WebGL animates the original water texels.
 if(!gpuActive){
  ctx.save();ctx.lineCap='round';ctx.lineWidth=1;
  for(const stream of WATER){
   ctx.save();ctx.beginPath();stream.clip.forEach((p,i)=>i?ctx.lineTo(p[0]*width,p[1]*height):ctx.moveTo(p[0]*width,p[1]*height));ctx.closePath();ctx.clip();
   for(let j=0;j<7;j++){
    const t=((time*.105+j/7)%1+1)%1,pos=t*(stream.line.length-1),i=Math.min(stream.line.length-2,Math.floor(pos)),q=pos-i;
    const a=stream.line[i],b=stream.line[i+1],x=(a[0]+(b[0]-a[0])*q)*width,y=(a[1]+(b[1]-a[1])*q)*height;
    ctx.strokeStyle='rgba(195,250,241,'+(.09+.16*Math.sin(t*Math.PI))+')';
    ctx.beginPath();ctx.moveTo(x-8,y+3);ctx.quadraticCurveTo(x,y-2,x+8,y-4);ctx.stroke();
   }
   ctx.restore();
  }
  ctx.restore();
 }
 // Warm localized lantern light; does not cover lanes or units.
 for(let i=0;i<LIGHTS.length;i++){
  const [x,y]=LIGHTS[i],px=x*width,py=y*height,r=width*(i===6?.055:.023);
  const glow=ctx.createRadialGradient(px,py,0,px,py,r);
  glow.addColorStop(0,'rgba(255,219,132,'+(.13+.045*Math.sin(time*3.7+i*2)+.025*Math.sin(time*7.1+i))+')');
  glow.addColorStop(1,'rgba(255,192,72,0)');ctx.fillStyle=glow;ctx.fillRect(px-r,py-r,r*2,r*2);
 }
}
