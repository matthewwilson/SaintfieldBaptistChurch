/* Film-only optical finishing pass. Depth-tested world rendering goes into a
   colour/depth target; bloom and film texture are applied after the opaque
   and volumetric geometry so hot highlights spread across adjacent pixels. */
const VS=`attribute vec2 aClip; varying vec2 vUv;
void main(){vUv=aClip*.5+.5;gl_Position=vec4(aClip,0.,1.);}`;
const FS=`precision mediump float;
uniform sampler2D uFilm;uniform vec2 uPixel;uniform float uTime,uDay,uEnergy,uMotion;
varying vec2 vUv;
float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
vec3 bright(vec2 uv){vec3 c=texture2D(uFilm,uv).rgb;return c*smoothstep(.57,.92,max(c.r,max(c.g,c.b)))*smoothstep(.38,.77,luma(c));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
 vec2 uv=vUv,p=uPixel;
 vec3 c=texture2D(uFilm,uv).rgb;
 // Final-frame spatial antialiasing. This is restrained so skin/metal
 // engraving and stone microgeometry are not erased by the grade.
 vec3 l=texture2D(uFilm,uv-vec2(p.x,0.)).rgb,r=texture2D(uFilm,uv+vec2(p.x,0.)).rgb;
 vec3 b=texture2D(uFilm,uv-vec2(0.,p.y)).rgb,t=texture2D(uFilm,uv+vec2(0.,p.y)).rgb;
 float edge=max(abs(luma(l)-luma(r)),abs(luma(t)-luma(b)));
 c=mix(c,(c*2.+l+r+b+t)/6.,smoothstep(.10,.30,edge)*.32);
 vec3 glow=vec3(0.);
 for(int i=0;i<8;i++){
  float theta=float(i)*.785398;
  vec2 d=vec2(cos(theta),sin(theta))*p;
  glow+=bright(uv+d*4.)*.072+bright(uv+d*13.)*.046+bright(uv+d*29.)*.025;
 }
 // A warm halation on the destructive meteor, subtle cold highlights on
 // the statue; daylight resolves into neutral gold instead of orange wash.
 c+=glow*(.09+.39*uEnergy)*mix(vec3(1.13,.78,.53),vec3(1.,.92,.74),uDay);
 float y=luma(c);
 vec3 shadowTint=mix(vec3(.86,.94,1.07),vec3(.98,1.0,1.01),uDay);
 c=mix(c*shadowTint,c,smoothstep(.05,.62,y));
 c=pow(clamp(c,0.,1.),vec3(1.045-.065*uDay));
 float vig=1.-smoothstep(.32,.76,length((uv-.5)*vec2(1.,.82)))*.16;
 // A barely-visible, temporally stable texture on paused frames.
 float grain=(hash(gl_FragCoord.xy+floor(uTime*24.)*vec2(3.,13.))-.5)*.022;
 c=c*vig+grain*(.45+.55*(1.-y));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
export function createKingdomPost(gl,compile){
 let framebuffer,tex,depth,quad,program,attr,uni,w=0,h=0,ok=false;
 function destroy(){if(framebuffer)gl.deleteFramebuffer(framebuffer);if(tex)gl.deleteTexture(tex);if(depth)gl.deleteRenderbuffer(depth);if(quad)gl.deleteBuffer(quad);if(program)gl.deleteProgram(program);}
 try{
  program=compile(gl,VS,FS);attr=gl.getAttribLocation(program,'aClip');
  uni=Object.fromEntries(['uFilm','uPixel','uTime','uDay','uEnergy','uMotion'].map(n=>[n,gl.getUniformLocation(program,n)]));
  framebuffer=gl.createFramebuffer();tex=gl.createTexture();depth=gl.createRenderbuffer();quad=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 }catch(e){destroy();console.warn('Film optics unavailable',e.message);return null}
 return {
  begin(width,height){
   if(width!==w||height!==h){
    w=width;h=height;
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.activeTexture(gl.TEXTURE0);
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,ok?framebuffer:null);
   return ok;
  },
  end(time,day,energy){
   if(!ok)return;
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
   gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,quad);
   gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(uni.uFilm,3);
   gl.uniform2f(uni.uPixel,1/w,1/h);gl.uniform1f(uni.uTime,time);gl.uniform1f(uni.uDay,day);gl.uniform1f(uni.uEnergy,energy);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.activeTexture(gl.TEXTURE0);
  },
  dispose:destroy
 };
}
