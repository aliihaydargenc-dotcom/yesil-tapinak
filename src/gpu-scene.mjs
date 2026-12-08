// WebGL2 background and batched ambient particles; Canvas retains gameplay overlays.
const MAP_VS = `#version 300 es
in vec2 aPos; in vec2 aUV; out vec2 uv;
void main(){gl_Position=vec4(aPos,0.,1.);uv=aUV;}`;
const MAP_FS = `#version 300 es
precision mediump float; uniform sampler2D uMap; uniform float uTime; uniform float uRiver; in vec2 uv; out vec4 outColor;
void main(){
 vec4 base=texture(uMap,uv);
 // Constrain distortion to the original teal river pixels of map one.
 float band=smoothstep(.025,.065,base.g-base.r)*smoothstep(.005,.045,base.b-base.r)*uRiver;
 float corridor=1.-smoothstep(.065,.115,abs(uv.y-(.68-.36*uv.x)));
 float mask=band*corridor;
 vec2 delta=vec2(sin(uv.y*55.+uv.x*14.-uTime*1.8)*.0016,cos(uv.x*45.+uTime*1.25)*.0011);
 vec4 moved=texture(uMap,clamp(uv+delta*mask,0.,1.));
 float glint=(sin(uv.x*120.+uv.y*80.+uTime*2.1)*.5+.5)*.035*mask;
 outColor=vec4(mix(base.rgb,moved.rgb,mask*.72)+vec3(.5,1.,.9)*glint,base.a);
}`;
const POINT_VS = `#version 300 es
in vec2 aPos; in float aSize; in vec3 aColor; out vec3 color;
void main(){gl_Position=vec4(aPos.x*2.-1.,1.-aPos.y*2.,0.,1.);gl_PointSize=aSize;color=aColor;}`;
const POINT_FS = `#version 300 es
precision mediump float; in vec3 color; out vec4 outColor;
void main(){float d=length(gl_PointCoord-.5);float a=.55*(1.-smoothstep(.30,.5,d));outColor=vec4(color,a);}`;
function program(gl,vs,fs){
  const shaders=[];
  const p=gl.createProgram();
  try{
    for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }catch(e){gl.deleteProgram(p);throw e;}
  finally{for(const s of shaders)gl.deleteShader(s);}
}
function rgb(hex){
  const n=parseInt(String(hex).replace('#',''),16);
  return Number.isFinite(n)?[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]:[1,1,1];
}
export function createGpuScene(canvas,{disabled=false,force=false}={}){
  if(disabled||!canvas)return null;
  let gl, resources=null, image=null, lost=false, failed=false;
  const points=new Float32Array(512*6);
  function initialize(){
    const map=program(gl,MAP_VS,MAP_FS), dots=program(gl,POINT_VS,POINT_FS);
    const quad=gl.createBuffer(), particles=gl.createBuffer(), tex=gl.createTexture();
    const mapVao=gl.createVertexArray(), pointVao=gl.createVertexArray();
    gl.bindVertexArray(mapVao);gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,1,-1,1,1,-1,1,0,0,1,1,1,0]),gl.STATIC_DRAW);
    const attr=(p,name,size,stride,offset)=>{const loc=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride,offset);};
    attr(map,'aPos',2,16,0);attr(map,'aUV',2,16,8);
    gl.bindVertexArray(pointVao);gl.bindBuffer(gl.ARRAY_BUFFER,particles);
    gl.bufferData(gl.ARRAY_BUFFER,points.byteLength,gl.DYNAMIC_DRAW);
    attr(dots,'aPos',2,24,0);attr(dots,'aSize',1,24,8);attr(dots,'aColor',3,24,12);
    gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    resources={map,dots,particles,tex,mapVao,pointVao,timeLoc:gl.getUniformLocation(map,'uTime'),riverLoc:gl.getUniformLocation(map,'uRiver')};image=null;
  }
  try{
    gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
    if(!gl||!gl.createShader)return null;
    // Software rasterizers are unsuitable for default gameplay. Explicit test mode may override.
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const renderer=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
    if(!force&&/swiftshader|llvmpipe|softpipe|software rasterizer|software renderer/i.test(renderer)){
      canvas.hidden=true;
      return null;
    }
    initialize();
  }catch(_){return null;}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.hidden=true;});
  canvas.addEventListener('webglcontextrestored',()=>{try{initialize();lost=false;failed=false;}catch(_){failed=true;}});
  return {
    resize(w,h){if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;},
    draw(mapImage,ambient,region,scale,time=0){
      if(lost||failed||gl.isContextLost()||!mapImage?.complete||!mapImage.naturalWidth){canvas.hidden=true;return false;}
      try{
        const {map,dots,particles,tex,mapVao,pointVao,timeLoc,riverLoc}=resources;
        gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.BLEND);
        gl.clearColor(.063,.114,.102,1);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
        if(image!==mapImage){
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mapImage);
          if(gl.getError()!==gl.NO_ERROR)throw Error('Map upload failed');
          image=mapImage;
        }
        gl.useProgram(map);gl.uniform1f(timeLoc,time%4096);gl.uniform1f(riverLoc,region.id===1?1:0);gl.bindVertexArray(mapVao);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        const n=Math.min(ambient.length,512), leaf=rgb(region.leafCol), normal=rgb(region.ambientCol);
        for(let i=0;i<n;i++){const a=ambient[i],c=a.isLeaf?leaf:normal,o=i*6;
          points[o]=a.x;points[o+1]=a.y;points[o+2]=Math.max(1,a.r*2*scale);
          points[o+3]=c[0];points[o+4]=c[1];points[o+5]=c[2];}
        if(n){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(dots);gl.bindVertexArray(pointVao);gl.bindBuffer(gl.ARRAY_BUFFER,particles);
          gl.bufferSubData(gl.ARRAY_BUFFER,0,points,0,n*6);gl.drawArrays(gl.POINTS,0,n);gl.disable(gl.BLEND);}
        gl.bindVertexArray(null);canvas.hidden=false;return true;
      }catch(_){failed=true;canvas.hidden=true;return false;}
    }
  };
}
