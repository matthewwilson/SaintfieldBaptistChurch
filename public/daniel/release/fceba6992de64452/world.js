/* Daniel – interactive, dependency-free WebGL exhibition.
   All environments are original procedural 3D illustrations. No source PDF imagery. */
import { buildRoyalBanquet } from "./banquet.js";
import { buildBabylonGate } from "./babylon.js";
import { buildRoyalProvisions } from "./provisions.js";
import { buildScribalChamber } from "./scribal.js";
import { buildNightDwelling } from "./night.js";
import { buildRoyalAudience } from "./throne.js";
import { buildDreamLandscape, buildDreamSky } from "./dream.js";
import { LENGTH, IMPACT, STONE_START, GROWTH_START, GROWTH_END, CHAPTERS, PHASES, phaseAt, mountainGrowth, dawn, fractureMotion, buildKingdomMountain, buildKingdomStone, buildKingdomChaff, buildFractureCores, buildMeteorSparks } from "./kingdom.js";
import { cinemaCamera, cinemaGrade, stonePosition, meteorDirection } from "./kingdom-cinema.js";
import { createKingdomPost } from './kingdom-post.js';
const PI=Math.PI, TAU=PI*2;
const rnd=(n)=>{const f=Math.sin(n*127.1+311.7)*43758.5453;return f-Math.floor(f)};
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=t=>t*t*(3-2*t);
const col=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const C={sand:col('b79a70'),stone:col('c3a67c'),dark:col('6a5744'),brick:col('997655'),blue:col('254b75'),blue2:col('173e60'),gold:col('bc9954'),bronze:col('a67444'),silver:col('929eaa'),iron:col('455461'),clay:col('875546'),wood:col('56382b'),lightwood:col('936b45'),linen:col('c2ac86'),rust:col('9d4933'),green:col('596846'),deep:col('142436'),fire:col('ffb85d')};
const MAT={STONE:0,BLUE:1,GOLD:2,SILVER:3,BRONZE:4,IRON:5,CLAY:6,WOOD:7,FIRE:8,LEAF:9,FLOOR:10,LINEN:11,BASALT:12,COURT:13};
let statueHeroData=null,statueHeroPromise=null,gateGeometry=null,kingFracture=null;
async function requestStatueHero(){
 if(statueHeroData)return statueHeroData;
 if(!statueHeroPromise)statueHeroPromise=(async()=>{
  const r=await fetch('/daniel/assets/statue-hero.bin.gz?v=7');if(!r.ok)throw Error('Detailed model unavailable');
  // Some production hosts attach Content-Encoding: gzip to .gz files,
  // in which case fetch has already decoded the response.
  let bytes=await r.arrayBuffer();
  const header=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
  if(header[0]===0x1f&&header[1]===0x8b){
   if(typeof DecompressionStream==='undefined')throw Error('Compressed mesh not supported');
   bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  const view=new DataView(bytes);
  if(view.getUint32(0,false)!==0x44414e33)throw Error('Invalid statue mesh');
  const num=view.getUint32(4,true);if(bytes.byteLength!==8+num*16||num>1800000)throw Error('Invalid statue geometry');
  const data=new Float32Array(num*11);
  for(let i=0,j=0,o=8;i<num;i++,o+=16){
   data[j++]=view.getInt16(o,true)/1000;data[j++]=view.getInt16(o+2,true)/1000+.66;data[j++]=view.getInt16(o+4,true)/1000;
   data[j++]=view.getInt16(o+6,true)/32767;data[j++]=view.getInt16(o+8,true)/32767;data[j++]=view.getInt16(o+10,true)/32767;
   data[j++]=view.getUint8(o+12)/255;data[j++]=view.getUint8(o+13)/255;data[j++]=view.getUint8(o+14)/255;
   const m=view.getUint8(o+15);data[j++]=m>>4;data[j++]=m&15;
  }
  statueHeroData=data;return data;
 })().catch(err=>{statueHeroPromise=null;throw err});
 return statueHeroPromise;
}
class Mesh{
 constructor(){this.v=[]}
 tri(a,b,c,color,mat=0,part=-1,ns){
  const n=norm(cross(sub(b,a),sub(c,a)));
  [a,b,c].forEach((p,i)=>this.v.push(...p,...(ns?ns[i]:n),...color,mat,part));
 }
 quad(a,b,c,d,color,mat=0,part=-1){this.tri(a,b,c,color,mat,part);this.tri(a,c,d,color,mat,part)}
 box(x,y,z,w,h,d,color=C.stone,mat=0,part=-1,ry=0){
  const c=Math.cos(ry),s=Math.sin(ry);
  const p=(a,b,k)=>[x+a*c+k*s,y+b,z-a*s+k*c];
  const v=[p(-w/2,-h/2,-d/2),p(w/2,-h/2,-d/2),p(w/2,h/2,-d/2),p(-w/2,h/2,-d/2),p(-w/2,-h/2,d/2),p(w/2,-h/2,d/2),p(w/2,h/2,d/2),p(-w/2,h/2,d/2)];
  [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]].forEach(f=>this.quad(...f.map(i=>v[i]),color,mat,part));
 }
 // Lathed vessels, columns, armour and capitals.
 lathe(x,y,z,profile,color,mat=0,part=-1,n=24,ratio=1){
  const pt=(r,h,a)=>[x+r*Math.cos(a),y+h,z+r*ratio*Math.sin(a)];
  for(let k=0;k<profile.length-1;k++){
   const [r,h]=profile[k],[r2,h2]=profile[k+1],dh=h2-h,dr=r2-r;
   for(let j=0;j<n;j++){
    const a=j/n*TAU,b=(j+1)/n*TAU;
    const q=[pt(r,h,a),pt(r,h,b),pt(r2,h2,b),pt(r2,h2,a)];
    const na=norm([dh*Math.cos(a),-dr,dh*Math.sin(a)/ratio]),nb=norm([dh*Math.cos(b),-dr,dh*Math.sin(b)/ratio]);
    this.tri(q[0],q[2],q[1],color,mat,part,[na,nb,nb]);this.tri(q[0],q[3],q[2],color,mat,part,[na,na,nb])
   }
  }
 }
 ellipsoid(x,y,z,rx,ry,rz,color,mat=0,part=-1,rot=0,n=20,m=12){
  const c=Math.cos(rot),s=Math.sin(rot);
  const point=(a,b)=>{
   const p=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];
   const q=[p[0]*rx,p[1]*ry,p[2]*rz],nn=norm([p[0]/rx,p[1]/ry,p[2]/rz]);
   return [[x+q[0]*c-q[1]*s,y+q[0]*s+q[1]*c,z+q[2]],[nn[0]*c-nn[1]*s,nn[0]*s+nn[1]*c,nn[2]]]
  };
  for(let j=0;j<n;j++)for(let k=0;k<m;k++){
   const a=j/n*TAU,b=(j+1)/n*TAU,u=k/m*PI-PI/2,v=(k+1)/m*PI-PI/2;
   const q=[point(a,u),point(b,u),point(b,v),point(a,v)];
   this.tri(q[0][0],q[2][0],q[1][0],color,mat,part,[q[0][1],q[2][1],q[1][1]]);
   this.tri(q[0][0],q[3][0],q[2][0],color,mat,part,[q[0][1],q[3][1],q[2][1]]);
  }
 }
 taperBetween(a,b,ra,rb,color,mat=0,part=-1,n=12){
  const d=norm(sub(b,a)),side=norm(cross(d,Math.abs(d[1])>.95?[1,0,0]:[0,1,0])),up=cross(d,side);
  const ring=(p,r,t)=>add(p,add(mul(side,Math.cos(t)*r),mul(up,Math.sin(t)*r)));
  for(let i=0;i<n;i++){
   const t=i/n*TAU,s=(i+1)/n*TAU;
   this.quad(ring(a,ra,t),ring(a,ra,s),ring(b,rb,s),ring(b,rb,t),color,mat,part);
   this.tri(a,ring(a,ra,s),ring(a,ra,t),color,mat,part);this.tri(b,ring(b,rb,t),ring(b,rb,s),color,mat,part)
  }
 }
 arch(x,y,z,r,thick,depth,color=C.blue){
  for(let j=0;j<28;j++){
   const a=j/28*PI+.006,b=(j+1)/28*PI-.006;
   const p=(rad,t,zz)=>[x+Math.cos(t)*rad,y+Math.sin(t)*rad,z+zz];
   const pts=[p(r,a,depth/2),p(r,b,depth/2),p(r+thick,b,depth/2),p(r+thick,a,depth/2),p(r,a,-depth/2),p(r,b,-depth/2),p(r+thick,b,-depth/2),p(r+thick,a,-depth/2)];
   [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]].forEach(face=>this.quad(...face.map(i=>pts[i]),color,color===C.gold?MAT.GOLD:MAT.BLUE));
  }
 }
}
function ground(m,size=90){m.box(0,-.18,0,size,.35,size,C.sand,MAT.FLOOR)}
function steps(m,x,z,w,d,levels,h,color=C.stone){
 for(let i=0;i<levels;i++)m.box(x,(i+.5)*h,z-i*.32,w-.25*i,h,d-.55*i,color,MAT.STONE)
}
function crenels(m,x,y,z,w,d,color=C.blue){
 for(let i=0;i<Math.floor(w/.8);i++){
  const a=x-w/2+.4+i*.8;
  for(const dz of [-d/2+.4,d/2-.4]){m.box(a,y,z+dz,.57,.85,.65,color,MAT.BLUE);m.box(a,y+.45,z+dz,.68,.14,.75,C.gold,MAT.GOLD)}
 }
 for(let j=1;j<Math.floor(d/.8)-1;j++){
  for(const dx of [-w/2+.4,w/2-.4])m.box(x+dx,y,z-d/2+.4+j*.8,.65,.85,.57,color,MAT.BLUE)
 }
}
function relief(m,x,y,z,s=1){
 // Glazed-brick animal frieze: stylised striding lion in gold relief, not scripture imagery.
 const cc=C.gold; m.ellipsoid(x,y,z,.51*s,.19*s,.075*s,cc,MAT.GOLD,-1,0,12,7);
 m.ellipsoid(x+.46*s,y+.12*s,z,.19*s,.23*s,.09*s,cc,MAT.GOLD,-1,0,12,7);
 m.ellipsoid(x+.59*s,y+.16*s,z,.18*s,.10*s,.08*s,cc,MAT.GOLD,-1,0,10,6);
 for(let i=0;i<4;i++){const f=x+(-.35+i*.24)*s;m.taperBetween([f,y-.09*s,z],[f+(i%2?.09:-.06)*s,y-.43*s,z],.065*s,.043*s,cc,MAT.GOLD)}
 m.taperBetween([x-.46*s,y+.02*s,z],[x-.79*s,y+.27*s,z],.037*s,.032*s,cc,MAT.GOLD);
 m.taperBetween([x-.79*s,y+.27*s,z],[x-.70*s,y+.43*s,z],.032*s,.025*s,cc,MAT.GOLD);
}
function tower(m,x,z,w=5.2,h=11.4,d=5.5){
 m.box(x,h/2,z,w,h,d,C.blue,MAT.BLUE);m.box(x,.27,z,w+.4,.54,d+.4,C.dark);
 m.box(x,h-.25,z,w+.27,.4,d+.28,C.blue2,MAT.BLUE);
 m.box(x,h-.62,z,w+.15,.12,d+.16,C.gold,MAT.GOLD);
 m.box(x,1.05,z,w+.08,.14,d+.12,C.gold,MAT.GOLD);
 for(const dx of [-w/2+.17,w/2-.17]){
  m.box(x+dx,h/2,z+d/2+.07,.21,h-.6,.15,C.gold,MAT.GOLD);
  m.box(x+dx*.89,h/2,z+d/2+.05,.12,h-.6,.11,C.blue2,MAT.BLUE);
 }
 for(let j=0;j<4;j++){
  const y=2.05+j*2.1;
  m.box(x,y-.57,z+d/2+.03,w-.56,.075,.11,C.gold,MAT.GOLD);
  m.box(x,y+.61,z+d/2+.03,w-.56,.075,.11,C.gold,MAT.GOLD);
  for(let i=-1;i<=1;i++)relief(m,x+i*(w/3.5),y,z+d/2+.15,.65);
 }
 crenels(m,x,h+.35,z,w+.1,d+.1);
}
function ziggurat(m,x,z,scale=1,color=C.brick){
 for(let i=0;i<6;i++){
  const w=(16-i*2.25)*scale,h=(2.2-i*.16)*scale,y=(i*2.2-i*(i-1)*.08)*scale;
  m.box(x,y+h/2,z,w,h,w*.78,color,MAT.STONE);
  m.box(x,y+h-.18*scale,z,w+.3*scale,.28*scale,w*.78+.3*scale,C.stone,MAT.STONE)
 }
 m.box(x,12.4*scale,z,3.8*scale,2.4*scale,3.4*scale,C.blue,MAT.BLUE)
}
function palm(m,x,z,h=6){
 const trunk=C.lightwood;let a=[x,0,z];
 for(let i=1;i<=9;i++){const p=[x+.45*Math.sin(i/9*1.5),i*h/9,z+.1*i/9];m.taperBetween(a,p,.16-i*.004,.16-(i+1)*.004,trunk,MAT.WOOD, -1,10);a=p}
 for(let k=0;k<12;k++){
  const t=k/12*TAU+rnd(k)*.13;let prior=a;
  const length=2.1+rnd(k+4)*.8,dir=[Math.cos(t),0,Math.sin(t)],side=[-Math.sin(t),0,Math.cos(t)];
  for(let j=1;j<=15;j++){
   const f=j/15,l=f*length,yy=h+(1.1+rnd(k+13)*.3)*Math.sin(f*PI)-.85*f;
   const p=[a[0]+dir[0]*l,yy,a[2]+dir[2]*l];
   m.taperBetween(prior,p,.026*(1-f)+.006,.018*(1-f)+.004,C.green,MAT.LEAF,-1,5);
   const w=.48*Math.sin(f*PI)+.07;
   for(const sign of [-1,1]){
    const tip=add(p,add(mul(side,sign*w),[dir[0]*.27,-.12-dir[2]*.08,dir[2]*.27]));
    const mid=add(p,add(mul(side,sign*w*.62),[dir[0]*.13,.035,dir[2]*.13]));
    m.tri(prior,mid,tip,mul(C.green,.89+rnd(j+k*11)*.23),MAT.LEAF);
    m.tri(prior,tip,add(p,mul(dir,.085)),C.green,MAT.LEAF);
   }prior=p
  }
 }
}
function city(m,far=-30){
 for(let i=0;i<38;i++){
  let x=(rnd(i*3)*2-1)*42,z=far-rnd(i*3+1)*30,h=2+rnd(i*3+2)*6,w=2+rnd(i+92)*5;
  m.box(x,h/2,z,w,h,w*.7,C.brick);m.box(x,h,z,w+.22,.25,w*.7+.22,C.dark);
 }
 ziggurat(m,-9,far-16,1.16);
}
function gate(m){
 ground(m);city(m,-24);
 m.box(0,.012,5,8,.045,60,C.stone,MAT.FLOOR);
 tower(m,-5.0,0,4.5,11.2,6);tower(m,5.0,0,4.5,11.2,6);
 for(const s of [-1,1]){
  m.box(s*2.7,3.0,0,.9,6,6,C.blue,MAT.BLUE);
  m.box(s*2.32,3,3.12,.12,6,.2,C.gold,MAT.GOLD);
  m.box(s*9.6,3.6,-1,4.9,7.2,4.8,C.blue,MAT.BLUE);
  m.box(s*9.6,6.75,-1,5.0,.15,4.9,C.gold,MAT.GOLD);crenels(m,s*9.6,7.5,-1,4.9,4.8);
  for(let i=0;i<3;i++)relief(m,s*9.6+(i-1)*1.2,4.3,1.5,.75);
  for(let i=0;i<3;i++){palm(m,s*(8+i*1.8),8+i*6,6.0+i*.5)}
 }
 m.arch(0,6,0,2.3,1.05,6,C.blue);
 m.arch(0,6,3.08,2.30,.12,.18,C.gold);
 m.arch(0,6,3.10,3.25,.12,.18,C.gold);
 // Solid facing above the arch. The opening remains physically passable.
 for(let j=0;j<26;j++){
   const a=j/26*PI,b=(j+1)/26*PI,aa=[3.35*Math.cos(a),6+3.35*Math.sin(a)],bb=[3.35*Math.cos(b),6+3.35*Math.sin(b)];
   if(Math.max(Math.abs(aa[0]),Math.abs(bb[0]))<2.86){
    for(const dz of [-3,3])m.quad([aa[0],aa[1],dz],[bb[0],bb[1],dz],[bb[0],9.95,dz],[aa[0],9.95,dz],C.blue,MAT.BLUE);
   }
 }
 m.box(0,10.37,0,5.7,1.89,6,C.blue,MAT.BLUE);
 m.box(0,11.05,0,5.9,.17,6.1,C.gold,MAT.GOLD);
 crenels(m,0,11.65,0,5.7,6);
 for(let i=-2;i<=2;i++){m.box(i*.95,10.25,3.07,.45,.45,.11,C.gold,MAT.GOLD, -1,PI/4)}
 for(let j=0;j<14;j++){
   const z=4+j*2.7;
   for(const s of [-1,1]){m.box(s*4.65,.33,z,.34,.66,2.72,C.dark);m.box(s*4.65,.72,z,.47,.17,2.72,C.stone)}
 }
}
function column(m,x,z,h=8){
 m.box(x,.15,z,1.42,.3,1.42,C.stone);
 m.lathe(x,.3,z,[[.66,0],[.66,.18],[.55,.29],[.43,.4],[.4,h-.95],[.56,h-.76],[.56,h-.59],[.73,h-.45]],C.stone,MAT.STONE);
 m.lathe(x,.8,z,[[.435,0],[.435,.17]],C.gold,MAT.GOLD);
 m.lathe(x,h-.9,z,[[.49,0],[.54,.16],[.54,.26]],C.blue,MAT.BLUE);
 m.box(x,h-.28,z,1.35,.35,1.35,C.blue,MAT.BLUE);
 m.box(x,h-.08,z,1.42,.13,1.42,C.gold,MAT.GOLD);
 for(let i=0;i<12;i++){
  const a=i*TAU/12;
  m.taperBetween([x+.411*Math.cos(a),1.1,z+.411*Math.sin(a)],[x+.411*Math.cos(a),h-1.1,z+.411*Math.sin(a)],.024,.024,C.dark,MAT.STONE,-1,5)
 }
}
function torch(m,x,y,z){
 m.lathe(x,y,z,[[.08,0],[.08,.48],[.19,.52],[.24,.7],[.15,.77]],C.bronze,MAT.BRONZE);
 m.ellipsoid(x,y+.93,z,.13,.27,.13,C.fire,MAT.FIRE,-1,.1,12,8);
 m.ellipsoid(x+.08,y+.93,z,.05,.19,.06,col('ffe3a4'),MAT.FIRE,-1,-.3,10,6);
}
function hall(m,kind){
 ground(m,66);
 m.box(0,5,-13.7,24,10,.75,C.stone);m.box(0,.83,-13.2,24,1.6,.25,C.blue,MAT.BLUE);
 m.box(0,1.65,-13.06,24,.1,.13,C.gold,MAT.GOLD);
 m.box(0,8.75,-13.05,24,.55,.2,C.blue,MAT.BLUE);m.box(0,8.4,-13.03,24,.12,.2,C.gold,MAT.GOLD);
 for(const s of [-1,1]){
  m.box(s*11.6,5,-2,1,10,28,C.brick);
  m.box(s*11.0,1.0,-2,.18,2,28,C.blue,MAT.BLUE);
  m.box(s*10.88,2.1,-2,.1,.13,28,C.gold,MAT.GOLD);
  for(let j=0;j<5;j++){
   const z=-10+j*5.2;
   column(m,s*7.8,z,8.7);
   m.box(s*7.8,9.05,z,2.1,.8,5.6,C.stone);
   torch(m,s*7.8,3.45,z+.63)
  }
  for(let i=0;i<7;i++)relief(m,s*(.9+i*1.5),4.8,-13.02,.65)
 }
 m.box(0,9.35,-6,24,.5,15,C.dark);
 // Distant arch and carved panel.
 m.box(0,4.7,-13.08,5.8,7.7,.22,C.blue2,MAT.BLUE);
 m.arch(0,5.5,-12.9,2.18,.38,.16,C.blue);
 m.box(-2.4,3.2,-12.9,.39,4.6,.18,C.gold,MAT.GOLD);m.box(2.4,3.2,-12.9,.39,4.6,.18,C.gold,MAT.GOLD);
 for(let j=0;j<6;j++){m.box(0,.027,-9+j*3.5,5.7,.045,3.35,j%2?C.rust:C.dark,MAT.LINEN);m.box(0,.064,-9+j*3.5,5.3,.013,.085,C.gold,MAT.GOLD)}
}
function vessel(m,x,y,z,s=1,color=C.bronze,material=MAT.BRONZE,shape=0){
 const profiles=[
 [[0,0],[.27,0],[.33,.09],[.24,.18],[.38,.27],[.48,.53],[.46,.72],[.30,.86],[.18,.94],[.19,1.05],[.26,1.09],[.27,1.14],[.20,1.16],[.16,1.12],[.15,.98],[.22,.90]],
 [[0,0],[.3,0],[.36,.08],[.22,.13],[.27,.19],[.5,.33],[.61,.51],[.64,.57],[.56,.62],[.52,.54],[.43,.4],[.24,.26],[.12,.22],[0,.22]],
 [[0,0],[.22,0],[.27,.08],[.24,.13],[.15,.17],[.08,.45],[.31,.59],[.39,.84],[.36,.91],[.31,.90],[.25,.72],[.05,.57]]
 ];
 m.lathe(x,y,z,profiles[shape].map(([a,b])=>[a*s,b*s]),color,material);
 if(shape===0)m.lathe(x,y,z,[[.40*s,.33*s],[.42*s,.35*s],[.42*s,.38*s],[.40*s,.4*s]],C.gold,MAT.GOLD)
}
function table(m,x,z,w=5.6,d=2.4,h=1.5){
 m.box(x,h-.10,z,w,.22,d,C.lightwood,MAT.WOOD);
 m.box(x,h-.24,z,w+.1,.1,d+.1,C.gold,MAT.GOLD);
 for(const i of [-1,1])for(const j of [-1,1]){
  m.lathe(x+i*(w/2-.32),0,z+j*(d/2-.28),[[.17,0],[.22,.12],[.13,.28],[.115,h-.45],[.25,h-.32]],C.wood,MAT.WOOD);
 }
}
function feast(m,provisions=false){
 hall(m);
 const y=1.55;
 table(m,0,0,provisions?5.3:8,3,1.5);
 if(!provisions){
  m.box(0,1.59,0,7.5,.026,1.05,C.rust,MAT.LINEN);
  for(let i=0;i<5;i++){const x=-3.1+i*1.55;vessel(m,x,y,-.72,.9,C.gold,MAT.GOLD,2);vessel(m,x,y,.57,.95,C.silver,MAT.SILVER,1)}
  vessel(m,0,y,0,1.3,C.gold,MAT.GOLD);
  for(let i=0;i<3;i++)m.ellipsoid(-2.3+i*.43,y+.24,0,.27,.20,.29,col('c79763'),MAT.STONE);
  for(const s of [-1,1])for(let i=0;i<5;i++){m.box(-3.1+i*1.55,.36,s*2.5,1.1,.6,.86,C.wood,MAT.WOOD);m.box(-3.1+i*1.55,.72,s*2.5,1,.19,.78,C.rust,MAT.LINEN)}
 }else{
  vessel(m,-1.65,y,-.55,1.5,C.clay,MAT.CLAY);vessel(m,-.65,y,-.65,1.13,C.clay,MAT.CLAY);
  vessel(m,1.25,y,.14,1.12,C.bronze,MAT.BRONZE,1);vessel(m,-.22,y,.55,.95,C.clay,MAT.CLAY,1);
  for(let i=0;i<27;i++){const r=.38*Math.sqrt(rnd(i+22)),a=rnd(i+12)*TAU; m.ellipsoid(1.25+r*Math.cos(a),y+.36+rnd(i)*.15,.14+r*Math.sin(a),.105,.075,.11,i%3===0?C.green:col('a49b62'),MAT.LEAF,-1,0,8,5)}
  vessel(m,2.1,y,-.75,.8,C.iron,MAT.IRON,2)
 }
}
function library(m){
 hall(m);
 for(const x of [-5.3,5.3]){
  m.box(x,2.65,-7,3.4,5.1,.32,C.wood,MAT.WOOD);
  for(let j=0;j<4;j++){
   const y=.5+j*1.2;m.box(x,y,-6.38,3.5,.2,1.2,C.lightwood,MAT.WOOD);
   for(let i=0;i<7;i++){
    const a=x-1.42+i*.47;
    m.box(a,y+.35,-6.33,.35,.5+rnd(i+j*7)*.29,.43,C.clay,MAT.CLAY,-1,rnd(i+j*7)*.12-.06)
   }
  }
  m.box(x-1.65,2.65,-6.44,.22,5.25,1.3,C.wood,MAT.WOOD);m.box(x+1.65,2.65,-6.44,.22,5.25,1.3,C.wood,MAT.WOOD);
 }
 table(m,0,1,4.3,2.3,1.5);
 for(let i=0;i<5;i++){
  const x=-1.45+i*.72,z=.85+rnd(i)*.45;
  m.box(x,1.64,z,.57,.15,.85,C.clay,MAT.CLAY,-1,(rnd(i+3)-.5)*.35);
  for(let row=0;row<5;row++)for(let j=0;j<4;j++){m.box(x-.19+j*.12,1.725,z-.31+row*.15,.072,.008,.024,C.dark,MAT.STONE,-1,j%2?PI/4:-PI/4)}
 }
 m.taperBetween([-.9,1.58,1.75],[.4,1.65,1.7],.055,.02,C.lightwood,MAT.WOOD);
 vessel(m,1.7,1.55,.45,.6,C.bronze,MAT.BRONZE,1)
}
function terrace(m){
 ground(m);city(m,-17);
 m.box(0,.4,5,16,.8,14,C.stone);
 for(const s of [-1,1]){m.box(s*7.8,1.48,5,.5,1.5,15,C.blue,MAT.BLUE);m.box(s*7.8,2.29,5,.65,.15,15,C.gold,MAT.GOLD);}
 m.box(0,1.45,-1.8,16,1.3,.4,C.blue,MAT.BLUE);m.box(0,2.16,-1.8,16,.15,.6,C.gold,MAT.GOLD);
 for(let i=-7;i<=7;i++){m.box(i,2.55,-1.8,.62,.65,.58,C.blue,MAT.BLUE)}
 for(const x of [-5.6,5.6]){column(m,x,-.3,5);torch(m,x,2.4,.24)}
 vessel(m,-1.6,.82,3,1.3,C.gold,MAT.GOLD);
 table(m,.7,4,3,1.6,1.5);vessel(m,.6,1.55,4,.7,C.bronze,MAT.BRONZE,1);
 for(let i=0;i<135;i++){
  const x=(rnd(i+12)*2-1)*58,y=11+rnd(i+211)*55,z=-85-rnd(i+81)*12,r=.018+rnd(i+323)*.065;
  m.box(x,y,z,r,r,r,col('c4d8ef'),MAT.FIRE)
 }
 m.ellipsoid(19,36,-83,2.2,2.2,.25,col('d1dddb'),MAT.FIRE,-1,0,30,16)
}
const SCENES=[
 {build:buildBabylonGate,cam:[-4.35,3.25,24.6],target:[.40,6.0,-.5],sky:['#142638','#bd8970','#edc090'],fog:[.43,.34,.275],sun:[.62,.36,.70],light:[1,.80,.57],look:'Ishtar Gate'},
 {build:buildRoyalBanquet,cam:[-3.1,3.0,8.85],target:[.45,2.00,-.18],sky:['#1d2431','#a16c45','#d1ab75'],fog:[.22,.16,.125],sun:[-.30,.54,.83],light:[1,.76,.52],look:'Royal banquet hall'},
 {build:buildRoyalProvisions,cam:[2.08,3.61,6.88],target:[.18,1.89,-.12],sky:['#222937','#b98e62','#e3c297'],fog:[.20,.155,.12],sun:[.72,.43,.55],light:[1,.81,.60],look:'Royal provisions'},
 {build:buildScribalChamber,cam:[2.01,3.56,6.47],target:[1.42,1.94,.48],sky:['#273646','#b28b61','#f4d39d'],fog:[.205,.163,.126],sun:[.75,.42,.51],light:[1,.85,.66],look:'Palace library'},
 {build:buildNightDwelling,cam:[-1.13,4.04,8.13],target:[1.02,1.94,-3.4],sky:['#071225','#20334d','#43536a'],fog:[.085,.126,.202],sun:[.30,.23,-.925],light:[.63,.77,1],look:'Babylon at night'},
 {build:buildRoyalAudience,cam:[-2.85,2.65,3.15],target:[.20,3.25,-8.02],sky:['#283341','#a68b6a','#d9c097'],fog:[.135,.105,.085],sun:[.76,.47,.45],light:[1,.82,.60],look:'Royal audience chamber'},
 {build:buildDreamLandscape,cam:[-3.0,1.95,14.1],target:[0,5.62,0],sky:['#081425','#364457','#8e7466'],fog:[.25,.285,.335],sun:[-.73,.69,.48],light:[1,.84,.65],look:'Nebuchadnezzar’s dream'},
 {build:buildDreamLandscape,cam:[-3.0,1.95,14.1],target:[0,5.62,0],sky:['#081425','#364457','#e5c18b'],fog:[.25,.285,.335],sun:[-.73,.69,.48],light:[1,.84,.65],look:'The kingdom that shall stand'}
];
const isolated={...SCENES[6],cam:[-.72,3.15,15.15],target:[0,5.42,0],look:'The image'};
function matMul(a,b){let r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[i*4+j]+=a[k*4+j]*b[i*4+k];return r}
function view(eye,target){
 const f=norm(sub(eye,target)),r=norm(cross([0,1,0],f)),u=cross(f,r);
 return new Float32Array([r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-dot(r,eye),-dot(u,eye),-dot(f,eye),1])
}
function perspective(fov,aspect,near,far,shiftX=0,shiftY=0){let f=1/Math.tan(fov/2);return new Float32Array([f/aspect,0,0,0,0,f,0,0,-shiftX,-shiftY,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])}
function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1])}
function project(m,p){let v=[...p,1],out=[];for(let j=0;j<4;j++)out[j]=v.reduce((s,x,i)=>s+x*m[i*4+j],0);return [out[0]/out[3],out[1]/out[3],out[2]/out[3]]}
const VS=`
attribute vec3 aPosition,aNormal,aColour;attribute float aMat,aPart;attribute vec4 aMotion;
uniform mat4 uVP,uLightVP;uniform float uTime,uNight,uThrone,uKingdom,uSequence,uGrowth;uniform vec3 uStoneCentre,uMeteorDir;
varying vec3 vPos,vNormal,vColour,vOriginal;varying float vMat,vPart;varying vec4 vShadow;
vec3 kRotate(vec3 p,float a,float b){
 float c=cos(a),s=sin(a);p=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
 c=cos(b);s=sin(b);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
}
void main(){vec3 p=aPosition,n=aNormal;
 if(uKingdom>.5){
  float t=uSequence;
  if(aMat>50.5&&aMat<51.5){
   float travel=clamp((t-${STONE_START.toFixed(2)})/(${IMPACT.toFixed(2)}-${STONE_START.toFixed(2)}),0.,1.);
   float age=max(0.,t-${IMPACT.toFixed(2)});
   // Tumbling accelerates during entry and arrests on collision.
   float roll=-travel*(2.4+travel*7.3)-smoothstep(0.,.62,age)*1.25;
   float yaw=travel*2.4+smoothstep(0.,.55,age)*.23;
   p=kRotate(p-vec3(0.,.73,0.),roll,yaw)*.95+uStoneCentre;
   n=kRotate(n,roll,yaw);
   p=mix(p,vec3(0.,.73,0.),smoothstep(${(GROWTH_START+.28).toFixed(2)},${(GROWTH_START+.92).toFixed(2)},t));
  }else if(aMat>51.5&&aMat<52.5){
   // Height rises slightly faster than the footprint, with an unsettled
   // advancing rock face that disappears as the massif reaches full scale.
   float grow=uGrowth,side=pow(grow,.87);
   p.xz*=side;p.y*=grow;p.y-=.92;
   float restless=smoothstep(.04,.24,grow)*(1.-smoothstep(.48,.96,grow));
   p.y+=sin(aPosition.x*3.1+aPosition.z*1.6+t*6.)*.12*restless;
  }else if(aMat>56.5&&aMat<58.5){
   vec3 c=aMotion.xyz;float seed=aMotion.w;
   vec3 axis=-normalize(uMeteorDir),side=normalize(cross(axis,vec3(0.,0.,1.))),up=normalize(cross(axis,side));
   float q=clamp((t-${STONE_START.toFixed(2)})/(${IMPACT.toFixed(2)}-${STONE_START.toFixed(2)}),0.,1.);
   float age=max(0.,t-${IMPACT.toFixed(2)});
   float phase=fract(c.z+t*(.38+seed*.29));
   float entry=smoothstep(0.,.20,q),fade=1.-smoothstep(${IMPACT.toFixed(2)},${(IMPACT+.58).toFixed(2)},t);
   if(aMat<57.5){
    float trail=phase*(5.+13.*q),width=.55+phase*3.1;
    vec3 origin=uStoneCentre+axis*trail+(side*c.x+up*c.y)*width;
    p=origin+(side*p.x+up*p.y+axis*p.z)*(entry*fade*(1.-phase)*(.5+seed*.8));
    n=normalize(side*n.x+up*n.y+axis*n.z);
   }else{
    vec3 dir=normalize(vec3(c.x-1.2,.33+seed*1.6,c.y));
    float flight=max(0.,age-seed*.09);
    vec3 origin=vec3(1.08,1.36,.61)+dir*(3.5+seed*9.)*flight;
    origin.y=max(.67,origin.y-flight*flight*5.4);
    p=origin+kRotate(p,seed*13.+flight*9.,seed*4.)*(smoothstep(0.,.035,flight)*(1.-smoothstep(.18,.74,flight)));
   }
  }else if(aMat>47.5&&aMat<49.5){
   float a=max(0.,t-${IMPACT.toFixed(2)});
   float r=length(p.xz-vec2(1.08,.61));
   float bowl=-.18*exp(-r*r*1.68)+.075*exp(-pow((r-1.12)*3.5,2.));
   p.y+=bowl*smoothstep(0.,.36,a)*(1.-smoothstep(${GROWTH_START.toFixed(2)},${(GROWTH_START+1.6).toFixed(2)},t));
  }else if((aPart>=0.&&aMat<7.)||(aMat>52.5&&aMat<56.5)){
   vec3 center=aMotion.xyz;float seed=aMotion.w;
   bool core=aMat>55.5,chaff=aMat>52.5&&!core,small=aMat>52.5&&aMat<53.5,ground=aMat>54.5&&aMat<55.5;
   float delay=ground?seed*.12:max(center.y-.68,0.)*.178+seed*.14;
   float age=max(0.,t-${IMPACT.toFixed(2)});
   float collapseAge=min(age,delay+.2);
   // The image loses its support first. Its connected upper mass pitches
   // backwards and down as one body until the local fracture arrives.
   float lean=-.37*smoothstep(.04,1.5,collapseAge);
   float sink=2.8*collapseAge*collapseAge/(1.+collapseAge*.8);
   vec3 pivot=vec3(0.,.65,0.);
   vec3 body=kRotate(center-pivot,-lean,lean*.07)+pivot+vec3(-collapseAge*.48,-sink,0.);
   if(ground)body=center;
   vec3 shift=body-center;
   float local=max(0.,t-${IMPACT.toFixed(2)}-delay);
   float v=seed*6.283185,spin=local*(2.+seed*5.2)+(chaff?seed*6.283185:0.);
   float scatter=smoothstep(0.,.16,local);
   float flight=pow(max(local-.25,0.),1.52);
   vec2 radial=normalize(center.xz-vec2(1.08,.61)+vec2(cos(v),sin(v))*.72);
   float push=(1.-exp(-local*3.4))*(.67+seed*2.8)*(1.15+max(0.,2.-center.y)*.5)*(ground?.32+seed*.74:1.);
   float drift=flight*(small?4.9:ground?.92:1.38);
   float x=radial.x*push-drift-(1.-exp(-local*3.))*max(0.,2.1-center.y)*.68+(small?sin(v+local*3.1)*local*.50:0.);
   float z=radial.y*push+sin(v)*local*.75-local*local*.18;
   float vy=ground?.8+seed*4.3:chaff?1.4+seed*2.8:seed*1.5;
   float drop=body.y+vy*local-local*local*(ground?5.3:small?.32:4.1);
   float y=max(.64,drop);
   if(small)y+=smoothstep(.9,2.6,local)*local*(.46+seed*.72)+sin(v+local*2.5)*local*.52;
   if(drop<.64&&!small)y+=(abs(sin(local*7.+seed*3.))*exp(-local*1.7))*.23;
   float vanish=1.-smoothstep(small?3.1:ground?1.0:2.3,small?6.9:ground?3.8:5.65,local);
   float scale=(chaff||core)?scatter*vanish:vanish;
   vec3 r=kRotate(p-center,spin-(ground?0.:lean),spin*.73);
   p=vec3(body.x+x,y,body.z+z)+r*scale;
   n=kRotate(n,spin-(ground?0.:lean),spin*.73);
  }
 }
if((uNight+uThrone)>.5&&abs(aMat-8.)<.4){p.x+=sin(uTime*7.1+p.y*32.+p.z*5.)*.013;p.z+=cos(uTime*5.9+p.y*23.)*.007;if(uThrone>.5&&aPart>=0.){p.x+=sin(uTime*8.2+p.z*14.)*.045*aPart;p.y+=sin(uTime*6.8+p.x*10.+p.z*9.)*.07*aPart;}}if(uNight>.5&&abs(aMat-39.)<.4){float bend=.013+.006*max(p.y,0.);p.x+=sin(uTime*.85+p.z*.14+p.y*.37)*bend;p.z+=cos(uTime*.63+p.x*.21)*bend*.51;}vPos=p;vNormal=n;vOriginal=aPosition;vColour=aColour;vMat=aMat;vPart=aPart;vShadow=uLightVP*vec4(p,1.);gl_Position=uVP*vec4(p,1.);}
`;
const FS=`
precision highp float;
varying vec3 vPos,vNormal,vColour,vOriginal;varying float vMat,vPart;varying vec4 vShadow;
uniform vec3 uEye,uSun,uLight,uFog,uStoneCentre,uMeteorDir;uniform float uTime,uSelected,uShadowEnabled,uNight;
uniform sampler2D uShadow,uEnv,uRockTex;
uniform float uRockReady;
uniform float uHero,uEnvReady,uBanquet,uProvisions,uScribal,uThrone,uDream,uKingdom,uSequence,uDawn,uGrowth;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float shadow(){vec3 p=vShadow.xyz/vShadow.w*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z<0.||p.z>1.)return 1.;float sh=0.;for(int x=-1;x<=1;x++){for(int y=-1;y<=1;y++){vec4 v=texture2D(uShadow,p.xy+vec2(float(x),float(y))/1024.);float d=v.r+v.g/255.;sh+=p.z-((uBanquet+uProvisions+uScribal+uThrone)>.5?.00070:vMat>20.5?.00155:.0035)<=d?1.:((uBanquet+uProvisions+uScribal+uThrone)>.5?.19:vMat>20.5?.28:.38);}}return mix(1.,sh/9.,uShadowEnabled);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 lightLobe(vec3 r,vec3 d,float spread,vec3 energy){return energy*pow(max(dot(r,normalize(d)),0.),spread);}
// Re-use the real illustrated dusk sky as a directional ambient reflection map.
 // The panoramic azimuth is mirrored; roughness broadens the reflected cloud image.
 vec3 skyReflection(vec3 r,float rough){
  vec2 az=normalize(vec2(r.x,r.z)+vec2(.00001));
  float u=acos(clamp(dot(az,normalize(vec2(-.72,.68))),-1.,1.))/3.14159;
  float v=.86-clamp(r.y,0.,1.)*.79;
  vec2 uv=vec2(.04+.92*u,v);
  float spread=rough*rough*.30;
  vec3 c=texture2D(uEnv,uv).rgb*.40;
  c+=texture2D(uEnv,uv+vec2(spread,0.)).rgb*.15;
  c+=texture2D(uEnv,uv-vec2(spread,0.)).rgb*.15;
  c+=texture2D(uEnv,uv+vec2(0.,spread)).rgb*.15;
  c+=texture2D(uEnv,uv-vec2(0.,spread)).rgb*.15;
  c=pow(max(c,vec3(0.)),vec3(2.2));
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(c,vec3(l),.23);c*=.73+2.10*pow(l,2.3);
  vec3 ground=vec3(.046,.052,.061)+vec3(.028,.020,.012)*pow(max(1.-abs(r.y),0.),3.);
  return mix(ground,c,smoothstep(-.22,.11,r.y));
 }
 vec3 metalEnvironment(vec3 r,float rough){
  float sky=smoothstep(-.25,.8,r.y);float horizon=pow(max(1.-abs(r.y),0.),4.);
  vec3 e=mix(vec3(.045,.038,.029),vec3(.20,.25,.32),sky)+vec3(.10,.105,.11)*horizon;
  e=mix(e,skyReflection(r,rough),uEnvReady*.72);
  float a=mix(39.,6.,clamp(rough*1.30,0.,1.));
  e+=lightLobe(r,vec3(-.73,.68,.76),a,vec3(2.05,1.77,1.35));
  e+=lightLobe(r,vec3(.8,.31,.78),a*.52,vec3(.48,.68,.91));
  e+=lightLobe(r,vec3(.47,.73,-.83),a*.67,vec3(1.7,1.28,.86));
  e+=lightLobe(r,vec3(-.95,.20,-.4),a*.33,vec3(.24,.37,.59));
  return e;
 }
vec3 statueSurface(vec3 originalN,vec3 V,vec3 L,float part,vec3 srgb){
 vec3 p=vOriginal;
 float coarse=noise(p*5.4)*.58+noise(p*19.2)*.42, fine=noise(p*59.0), pitting=noise(p*143.);
 float scratch=noise(p*vec3(113.,11.,93.));
 vec3 q=p*24.;
 float g=noise(q);
 vec3 grad=vec3(noise(q+vec3(.13,0,0)),noise(q+vec3(0,.13,0)),noise(q+vec3(0,0,.13)))-g;
 vec3 q2=p*89.;float small=noise(q2);vec3 micro=vec3(noise(q2+vec3(.17,0,0)),noise(q2+vec3(0,.17,0)),noise(q2+vec3(0,0,.17)))-small;
 vec3 N=normalize(originalN+(grad-originalN*dot(grad,originalN))*.28+(micro-originalN*dot(micro,originalN))*.18);
 float rough=part<.5?.40:part<1.5?.47:part<2.5?.44:part<3.5?.51:.53;
 rough=clamp(rough+(coarse-.5)*.15+(fine-.5)*.11, .19,.85);
 float metallic=.985;
 vec3 base=pow(srgb,vec3(2.2));
 base*=.84+.24*coarse+.11*fine;
 float age=smoothstep(.53,.77,noise(p*2.2+vec3(1.3,4.2,.6))*.66+noise(p*13.7)*.34);
 base=mix(base,base*.48,age*.64);rough+=age*.07;metallic-=age*.12;
 if(part>3.5){
  // Ragged inclusions of fired earth rather than a mottled metallic paint.
  vec3 warp=vec3(noise(p*9.3),noise(p*9.3+7.4),noise(p*9.3+15.1));
  vec3 cell=p*4.1+warp*.73;
  float field=noise(cell+vec3(3.1,1.4,6.2))*.84+noise(p*31.)*.16;
  float clay=smoothstep(.482,.527,field);
  float margin=1.-smoothstep(.008,.035,abs(field-.505));
  float pore=smoothstep(.57,.88,noise(p*88.)*.58+noise(p*181.)*.42);
  float crack=(1.-smoothstep(.008,.035,abs(noise(p*15.+warp*.61)-.50)))*smoothstep(.35,.66,noise(p*6.));
  float hair=(1.-smoothstep(.008,.028,abs(noise(p*39.+warp*.52)-.51)))*smoothstep(.43,.74,noise(p*13.));
  vec3 earth=mix(vec3(.052,.022,.010),vec3(.19,.074,.029),noise(p*14.2));
  earth*=.63+.53*noise(p*40.)-.37*pore-.55*crack-.23*hair;
  vec3 ferric=pow(vec3(.30,.34,.39),vec3(2.2))*(.77+.35*coarse);
  base=mix(ferric,earth,clay)*(1.-.49*margin);
  metallic=mix(.96,.005,clay);rough=mix(.45+.12*coarse,.81+.14*fine,clay);
  vec3 edgeGrad=vec3(noise(cell+vec3(.13,0,0)+vec3(3.1,1.4,6.2)),noise(cell+vec3(0,.13,0)+vec3(3.1,1.4,6.2)),noise(cell+vec3(0,0,.13)+vec3(3.1,1.4,6.2)))-noise(cell+vec3(3.1,1.4,6.2));
  N=normalize(N+(edgeGrad-originalN*dot(edgeGrad,originalN))*margin*1.25+(grad-originalN*dot(grad,originalN))*.85*clay+(micro-originalN*dot(micro,originalN))*.56*clay);
 }
 vec3 F0=mix(vec3(.04),base,metallic);
 float nv=max(dot(N,V),.005);
 vec3 H=normalize(V+L);
 float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
 float a2=pow(rough,4.0), d=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.0)+.00001);
 float k=pow(rough+1.,2.)*.125;
 float Gv=nv/(nv*(1.-k)+k),Gl=nl/(nl*(1.-k)+k);
 vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 spec=F*d*Gv*Gl/max(4.*nv*nl,.001);
 vec3 R=reflect(-V,N);
 vec3 Fresnel=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
 vec3 radiance=metalEnvironment(R,rough)*Fresnel*(.76+.28*coarse);
 radiance+=Fresnel*lightLobe(R,vec3(.42,.68,-.82),mix(28.,5.,rough),vec3(.55,.42,.27));
 radiance+=Fresnel*lightLobe(R,vec3(.83,.20,.63),mix(22.,4.,rough),vec3(.16,.24,.39));
 radiance+=spec*vec3(2.05,1.60,1.06)*nl*shadow();
 vec3 fill=vec3(.37,.46,.59)+vec3(2.28,1.72,1.13)*nl*shadow();
 radiance+=(1.-metallic)*base*fill*.72;
 // fine, coherent micro scratches and tiny worn pits add the cast-metal finish
 radiance*=.87+.16*fine+.09*scratch-.15*smoothstep(.58,.89,pitting);
 if(abs(part-uSelected)<.1)radiance+=vec3(.038,.022,.007)*(.5+pow(1.-nv,2.));
 return pow(aces(radiance*1.10),vec3(1./2.2));
}
// Physically informed interior shading, isolated from the other worlds.
vec3 banquetLight(vec3 N,vec3 V,vec3 base,vec3 F0,float metal,float rough,vec3 L,vec3 power){
 float nl=max(dot(N,L),0.);vec3 H=normalize(L+V);
 float nv=max(dot(N,V),.04),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
 float a2=rough*rough*rough*rough,d=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)+.0001);
 float k=pow(rough+1.,2.)*.125;
 vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
 float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
 return power*nl*((1.-metal)*base*.318+F*d*G/max(.01,4.*nl*nv));
}
vec3 banquetLamp(vec3 N,vec3 V,vec3 base,vec3 F0,float metal,float rough,vec3 p,float energy){
 vec3 d=p-vPos;float dist2=dot(d,d);return banquetLight(N,V,base,F0,metal,rough,normalize(d),vec3(1.,.61,.30)*energy/(1.+dist2*.76));
}
vec3 banquetSurface(vec3 N,vec3 V,vec3 L){
 float m=vMat,metal=step(1.5,m)*(1.-step(5.5,m)),rough=.72;
 float broad=noise(vPos*.72),grain=noise(vPos*19.),fine=noise(vPos*78.);
 vec3 base=pow(max(vColour,vec3(.015)),vec3(2.0));
 base*=.85+.18*broad+.13*grain+.06*fine;
 float bump=.09;
 if(metal>.5){
  float patina=noise(vPos*5.8);rough=.25+.22*patina+.05*fine;
  metal=.94;base*=.72+.38*patina+.11*fine;
  if(abs(m-3.)<.4){base=mix(base,vec3(.69,.68,.64),.48);rough*=.87;}
  if(abs(m-4.)<.4)rough*=.87;
  if(m>3.5){float oxide=smoothstep(.58,.80,broad*.55+patina*.45);base=mix(base,vec3(.038,.075,.053),oxide*.65);rough+=oxide*.22;metal-=oxide*.22;}
  // Hand-hammered variations and fine scratches, visible as the camera turns.
  bump=.15+.10*patina;
 }else if(abs(m-1.)<.4){
  vec2 uv=abs(N.y)>.7?vPos.xz:vec2(abs(N.z)>.65?vPos.x:vPos.z,vPos.y);
  vec2 q=uv/vec2(.48,.235);q.x+=mod(floor(q.y),2.)*.5;
  vec2 f=fract(q);float edge=smoothstep(.012,.05,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  float brick=hash(vec3(floor(q),floor(abs(N.x)*3.)));
  base*=mix(.38,.78+.44*brick,edge);rough=mix(.85,.29+.17*grain,edge);bump=.15;
 }else if(abs(m-7.)<.4){
  vec3 q=vPos*vec3(1.0,26.,22.);if(abs(N.x)>.7)q=vPos*vec3(22.,26.,1.);
  float w=noise(q+vec3(0.,noise(vPos*2.8)*2.,0.)),rings=sin(q.z*1.7+q.y*.78+noise(q*.7)*12.);
  base*=.69+.36*w+.16*rings;rough=.33+.21*w;bump=.16;
 }else if(abs(m-11.)<.4){
  float weave=sin(vPos.x*190.)*sin((vPos.z+vPos.y)*190.);
  base*=.87+.12*weave+.13*grain;rough=.88;bump=.16;
 }else if(abs(m-10.)<.4||abs(m-14.)<.4){
  float strata=noise(vPos*vec3(2.3,10.,2.3)),pits=noise(vPos*39.);
  base*=.70+.24*strata+.18*pits+.14*broad;rough=.8;bump=.26;
 }else if(abs(m-16.)<.4){
  float pores=noise(vPos*85.),crust=noise(vPos*11.),toasting=noise(vPos*7.2);
  base*=.57+.46*crust+.18*pores;
  base=mix(base,base*vec3(.63,.40,.23),smoothstep(.54,.87,toasting)*.82);
  rough=.87;bump=.30;
 }else if(abs(m-17.)<.4){
  base*=.79+.32*grain;rough=.32+.18*broad;bump=.08;
  float bloom=smoothstep(.49,.83,noise(vPos*29.));
  base=mix(base,base+vec3(.035,.044,.05),bloom*.26);
 }
 else if(abs(m-19.)<.4){rough=.13;bump=.002;}
 else if(abs(m-6.)<.4){rough=.63;bump=.19;}
 if(abs(m-8.)<.4){
  float flicker=.92+.08*sin(uTime*6.7+vPos.x*2.)+.045*sin(uTime*12.3+vPos.z);
  return pow(aces(vec3(2.9,1.15,.22)*pow(vColour,vec3(.6))*flicker),vec3(1./2.2));
 }
 vec3 q=vPos*43.;float h=noise(q);
 vec3 g=vec3(noise(q+vec3(.24,0,0)),noise(q+vec3(0,.24,0)),noise(q+vec3(0,0,.24)))-h;
 N=normalize(N+(g-N*dot(N,g))*bump);
 vec3 F0=mix(vec3(.042),base,metal);
 vec3 R=reflect(-V,N);
 float facing=max(dot(N,V),.0);
 vec3 fresnel=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-facing,5.);
 // Warm entrance light and reflected strips of light between the columns.
 vec3 env=vec3(.041,.030,.020)+vec3(.090,.105,.15)*max(R.y,0.);
 env+=lightLobe(R,vec3(-.4,.65,.68),mix(54.,4.,rough),vec3(2.65,1.97,1.13));
 env+=lightLobe(R,vec3(.87,.22,.2),mix(44.,5.5,rough),vec3(.69,.36,.14));
 env+=lightLobe(R,vec3(-.68,.15,-.7),mix(45.,4.,rough),vec3(.24,.34,.43));
 env+=lightLobe(R,vec3(.15,.5,-1.),mix(42.,4.,rough),vec3(.47,.25,.10));
 float sh=shadow();
 // Downward-facing surfaces darken naturally; near-floor reflected fill softens shadows.
 float amb=.11+.18*max(N.y,0.)+.065*max(N.z,0.);
 float distant=1./(1.+max(0.,-vPos.z-1.)*.093);
 // The open courtyard casts a broad diagonal shaft across the banquet.
 float beamAxis=vPos.x+vPos.z*.37-.15;
 float beam=exp(-pow(beamAxis/4.8,4.))*exp(-pow((vPos.y-1.9)/5.8,4.));
 float key=.12+.88*beam;
 // Contact occlusion under the furniture and at the base of the walls.
 float tableOccl=exp(-pow(vPos.x/4.3,8.)-pow(vPos.z/1.52,6.))*(1.-smoothstep(.01,1.05,vPos.y));
 float wallOccl=exp(-pow((10.5-abs(vPos.x))/.73,2.))*(1.-smoothstep(.04,1.1,vPos.y));
 float ao=1.-.42*tableOccl-.26*wallOccl;
 if(abs(vPos.y-1.60)<.05){
  float nearVessel=exp(-dot(vPos.xz-vec2(.47,-.20),vPos.xz-vec2(.47,-.20))*6.);
  nearVessel+=exp(-dot(vPos.xz-vec2(-1.43,.35),vPos.xz-vec2(-1.43,.35))*6.);
  nearVessel+=exp(-dot(vPos.xz-vec2(1.85,.55),vPos.xz-vec2(1.85,.55))*6.);
  nearVessel+=exp(-dot(vPos.xz-vec2(-2.85,-.63),vPos.xz-vec2(-2.85,-.63))*11.);
  nearVessel+=exp(-dot(vPos.xz-vec2(3.2,-.75),vPos.xz-vec2(3.2,-.75))*11.);
  ao*=1.-.38*clamp(nearVessel,0.,1.);
 }
 vec3 radiance=(1.-metal)*base*(vec3(.45,.53,.70)*amb+vec3(.075,.045,.029))*distant;
 radiance+=env*fresnel*(.47+.53*sh)*(.42+.58*key);
 radiance+=banquetLight(N,V,base,F0,metal,rough,L,vec3(3.2,2.31,1.35)*sh*distant*key);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-7.9,3.80,.71),10.);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(7.9,3.80,.71),8.);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-7.9,3.80,-5.19),9.);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(7.9,3.80,-5.19),8.);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(2.9,3.80,-14.05),8.);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-2.9,3.80,-14.05),8.);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-.53,2.09,-.05),.85);
 float lower=smoothstep(.02,.90,vPos.y);
 radiance*=ao*(.62+.38*lower);
 float fog=1.-exp(-pow(length(uEye-vPos)*.008,1.65));
 // Subtle aerial scattering near burning oil, occluded by the geometry.
 vec3 ray=normalize(vPos-uEye);float depth=length(vPos-uEye);
 float glow=0.;
 vec3 lamp=vec3(7.9,3.79,.71)-uEye;float t=dot(lamp,ray);
 if(t>0.&&t<depth+.14)glow+=exp(-dot(lamp-ray*t,lamp-ray*t)*6.2)*.11;
 lamp=vec3(-7.9,3.79,.71)-uEye;t=dot(lamp,ray);
 if(t>0.&&t<depth+.14)glow+=exp(-dot(lamp-ray*t,lamp-ray*t)*6.2)*.11;
 lamp=vec3(7.9,3.79,-5.19)-uEye;t=dot(lamp,ray);
 if(t>0.&&t<depth+.14)glow+=exp(-dot(lamp-ray*t,lamp-ray*t)*6.2)*.10;
 lamp=vec3(-.53,2.09,-.05)-uEye;t=dot(lamp,ray);
 if(t>0.&&t<depth+.14)glow+=exp(-dot(lamp-ray*t,lamp-ray*t)*110.)*.13;
 radiance+=vec3(1.,.49,.19)*glow;
 vec3 shade=pow(aces(radiance*1.05),vec3(1./2.2));
 return mix(shade,uFog,fog);
}
// The steward's quieter room: ceramic, woven fibre, pulse and water
// materials under directional light passing through a genuine wall opening.
vec3 provisionSurface(vec3 N,vec3 V,vec3 L){
 float m=vMat,metal=step(1.5,m)*(1.-step(5.5,m)),rough=.75,bump=.10;
 vec3 p=vPos;
 float cloud=noise(p*.78),grain=noise(p*18.),fine=noise(p*81.),detail=noise(p*137.);
 vec3 base=pow(max(vColour,vec3(.009)),vec3(2.10));
 base*=.86+.19*cloud+.12*grain+.065*fine;
 float water=1.-step(.4,abs(m-20.));
 if(abs(m-8.)<.4){
  float flicker=.94+.06*sin(uTime*7.7+p.x*2.)+.035*sin(uTime*12.3+p.z);
  return pow(aces(vec3(3.2,1.49,.37)*pow(vColour,vec3(.6))*flicker),vec3(1./2.2));
 }
 if(metal>.5){
  float oxide=noise(p*4.8),hammer=noise(p*36.);
  metal=.94;rough=.24+.22*oxide+.08*hammer;bump=.25;
  base*=.68+.52*oxide+.14*hammer;
  if(abs(m-3.)<.4){base=mix(base,vec3(.65,.64,.60),.37);rough*=.83;}
  if(m>3.5){float a=smoothstep(.57,.86,oxide*.60+cloud*.40);base=mix(base,vec3(.057,.078,.042),a*.58);rough+=a*.20;metal-=a*.22;}
 }else if(abs(m-6.)<.4){
  // Fired clay retains wheel marks, mineral inclusions and soft handmade variation.
  float lines=noise(p*vec3(3.0,82.,3.0)),mineral=noise(p*128.);
  float slip=noise(p*vec3(2.2,7.2,2.2));
  base*=.63+.25*slip+.13*lines+.14*mineral+.10*grain;
  base=mix(base,base*vec3(.73,.53,.34),smoothstep(.57,.86,slip)*.43);
  base*=.91+.18*noise(p*vec3(6.,1.8,6.));
  rough=.73+.12*slip;bump=.23;
 }else if(abs(m-18.)<.4){
  float seedSkin=noise(p*112.);
  base*=.78+.21*seedSkin+.13*detail;rough=.64+.16*fine;bump=.14;
 }else if(abs(m-15.)<.4){
  float fibres=noise(p*vec3(32.,96.,32.));base*=.75+.42*fibres+.12*grain;rough=.91;bump=.22;
 }else if(abs(m-7.)<.4){
  vec3 q=p*vec3(1.0,26.,22.);if(abs(N.x)>.69)q=p*vec3(23.,24.,1.0);
  float w=noise(q+vec3(0.,noise(p*2.3)*2.5,0.)),r=sin(q.z*1.8+q.y*.72+noise(q*.64)*12.);
  float fibres=noise(p*vec3(3.4,84.,57.));
  float knot=exp(-pow((p.x-.92)/.45,2.)-pow((p.z-.91)/.21,2.));
  base*=.64+.43*w+.085*r+.13*fibres-.17*knot;rough=.57+.16*w;bump=.20;
 }else if(abs(m-11.)<.4){
  float weave=sin(p.x*183.)*sin((p.z+p.y)*183.);
  base*=.83+.16*weave+.16*grain;rough=.94;bump=.18;
 }else if(abs(m-1.)<.4){
  vec2 uv=abs(N.y)>.7?p.xz:vec2(abs(N.z)>.65?p.x:p.z,p.y);
  vec2 q=uv/vec2(.42,.22);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q);
  float edge=smoothstep(.014,.055,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  float brick=hash(vec3(floor(q),floor(abs(N.x)*3.)));
  base*=mix(.49,.79+.38*brick,edge);rough=mix(.9,.38+.20*grain,edge);bump=.16;
 }else if(abs(m-10.)<.4||abs(m-14.)<.4){
  float strata=noise(p*vec3(2.2,8.,2.2)),pits=noise(p*44.);
  float age=noise(p*vec3(4.,.65,4.));
  base*=.52+.31*strata+.22*pits+.26*cloud+.14*age;rough=.92;bump=.27;
  float wear=noise(p*vec3(1.7,.37,1.7));
  base=mix(base,base*vec3(.65,.55,.43),smoothstep(.58,.85,wear)*.27);
 }else if(abs(m-16.)<.4){
  float crust=noise(p*11.),toast=noise(p*6.8);base*=.58+.47*crust+.19*fine;
  base=mix(base,base*vec3(.66,.44,.24),smoothstep(.52,.85,toast)*.77);
  rough=.89;bump=.26;
 }else if(abs(m-17.)<.4){
  base*=.77+.29*grain;rough=.35+.14*cloud;bump=.08;
 }else if(abs(m-19.)<.4){rough=.13;bump=.02;}
 if(water>.5){
  // Near-colourless liquid reflects the room and the bright window.
  base=vec3(.145,.127,.099)*(.91+.16*cloud);rough=.075;bump=.012;
  N=normalize(N+vec3(sin(p.x*38.+p.z*16.)*.006,0.,cos(p.z*29.+p.x*13.)*.006));
 }
 vec3 q=p*47.;float h=noise(q);vec3 g=vec3(noise(q+vec3(.22,0,0)),noise(q+vec3(0,.22,0)),noise(q+vec3(0,0,.22)))-h;
 N=normalize(N+(g-N*dot(g,N))*bump);
 vec3 F0=mix(vec3(water>.5?.023:.042),base,metal);
 vec3 R=reflect(-V,N);
 float nv=max(dot(N,V),0.);
 vec3 fresnel=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
 // A large window creates a coherent reflection on the silverware, bronze
 // and open water, while the remainder reflects dark timber and stone.
 vec3 env=vec3(.048,.038,.030)+vec3(.13,.145,.16)*max(R.y,0.);
 env+=lightLobe(R,vec3(.82,.42,.38),mix(45.,4.,rough),vec3(3.40,2.69,1.72));
 env+=lightLobe(R,vec3(.53,.20,.82),mix(24.,3.,rough),vec3(1.01,.77,.45));
 env+=lightLobe(R,vec3(-.67,.21,-.58),mix(23.,3.5,rough),vec3(.34,.36,.35));
 env+=lightLobe(R,vec3(-.29,.11,.78),mix(42.,4.,rough),vec3(.31,.19,.11));
 float sh=shadow();
 // A direction only qualifies as direct light when its ray passes through
 // the actual window. This also prevents sunlight leaking through ceiling.
 float windowT=(6.32-p.x)/max(L.x,.01);vec3 openingHit=p+windowT*L;
 float aperture=smoothstep(2.2,2.48,openingHit.y)*(1.-smoothstep(5.24,5.50,openingHit.y))
   *smoothstep(2.75,3.03,openingHit.z)*(1.-smoothstep(8.55,8.86,openingHit.z))*step(0.,windowT);
 float windowKey=.055+.945*aperture;
 float ambient=.14+.19*max(N.y,0.)+.08*max(N.z,0.);
 // The narrow room provides a stronger contact darkening beneath the table
 // and within the pots, especially around the grain-covered bowl.
 float under=exp(-pow(p.x/3.12,8.)-pow(p.z/1.30,6.))*(1.-smoothstep(.03,1.03,p.y));
 float wall=exp(-pow((6.27-abs(p.x))/.71,2.))*(1.-smoothstep(.02,.88,p.y));
 float ao=1.-.44*under-.25*wall;
 if(abs(p.y-1.49)<.06){
  float c=exp(-dot(p.xz-vec2(.90,.58),p.xz-vec2(.90,.58))*4.5)
  +exp(-dot(p.xz-vec2(2.10,-.57),p.xz-vec2(2.10,-.57))*7.0)
  +exp(-dot(p.xz-vec2(-2.39,-.53),p.xz-vec2(-2.39,-.53))*8.)
  +exp(-dot(p.xz-vec2(-1.85,.63),p.xz-vec2(-1.85,.63))*5.);
  ao*=1.-.39*clamp(c,0.,1.);
 }
 if(abs(m-18.)<.4)ao*=.82+.18*max(N.y,0.);
 vec3 radiance=(1.-metal)*base*(vec3(.40,.49,.63)*ambient+vec3(.055,.040,.028));
 radiance+=env*fresnel*(.46+.54*sh)*(.70+.30*windowKey);
 radiance+=banquetLight(N,V,base,F0,metal,rough,L,vec3(4.18,3.05,1.69)*sh*windowKey);
 // Additional soft reflected sunlight and low flame light; the two offerings
 // remain readable while the plain vessels are picked out by the window.
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(4.45,4.05,3.80),3.4);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-.52,1.88,.01),1.12);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-2.90,3.37,3.90),5.3);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(4.37,1.92,-5.52),2.95);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-4.3,2.60,-10.8),4.4);
 radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-3.04,3.08,-8.35),3.5);
 if(water>.5){radiance=mix(radiance,env*fresnel+vec3(.045,.031,.018),.40);}
 radiance*=ao*(.72+.28*smoothstep(.03,.91,p.y));
 // Approximate forward scattering through the real opening. A few samples
 // along the viewing ray reveal a very subtle shaft of dusty sunlight.
 float depth=length(p-uEye);vec3 ray=(p-uEye)/max(.001,depth);float beam=0.;
 for(int j=0;j<6;j++){
  vec3 s=uEye+ray*(depth*(float(j)+.5)/6.);
  float t=(6.32-s.x)/max(L.x,.01);vec3 hit=s+t*L;
  float aperture=smoothstep(2.4,2.72,hit.y)*(1.-smoothstep(5.18,5.40,hit.y))*smoothstep(2.85,3.25,hit.z)*(1.-smoothstep(8.50,8.80,hit.z));
  aperture*=smoothstep(0.,.7,t)*(1.-smoothstep(11.0,13.0,t));
  float slat=1.-.72*exp(-pow((hit.z-4.12)/.076,2.));
  beam+=aperture*slat;
 }
 radiance+=vec3(.72,.46,.24)*beam*min(depth,14.)*.0011;
 float fog=1.-exp(-pow(depth*.0067,1.65));
 vec3 shade=pow(aces(radiance*1.13),vec3(1./2.2));
 return mix(shade,uFog,fog);
}
// A celestial sky and the subdued materials of a private Babylonian
// dwelling. All sources remain attached to actual three-dimensional objects.
float nightFBM(vec3 q){return .53*noise(q)+.25*noise(q*2.03+vec3(8.7,2.1,3.))+ .13*noise(q*4.12+vec3(7.,4.,3.))+.065*noise(q*8.22);}
vec3 nightSky(vec3 D,vec3 L){
 D=normalize(D);
 float h=max(D.y,0.),toMoon=max(dot(D,L),0.),dm=length(D-L);
 vec3 dark=vec3(.003,.007,.017),horizon=vec3(.025,.039,.075);
 vec3 sky=mix(horizon,dark,smoothstep(-.10,.65,D.y));
 // A sparse angular star field. Orientation remains fixed as the user orbits.
 vec2 q=vec2(atan(D.z,D.x),asin(clamp(D.y,-1.,1.)))*265.;
 vec2 cell=floor(q),f=fract(q)-.5;
 float rn=hash(vec3(cell,6.7)),star=0.;
 if(rn>.978){
  vec2 c=vec2(hash(vec3(cell,1.3)),hash(vec3(cell,3.6)))*.37-.185;
  float radius=.085+.095*hash(vec3(cell,5.1));
  star=(1.-smoothstep(radius*.12,radius,length(f-c)))*(.23+.75*pow(rn,18.));
 }
 sky+=vec3(.48,.65,1.)*star*smoothstep(.025,.20,h);
 // Two slowly moving cloud layers, perspective-mapped onto an overhead
 // plane so they compress naturally towards the horizon.
 vec2 uv=D.xz/(max(D.y,0.)+.32);
 vec3 p=vec3(uv*2.6+vec2(uTime*.008,-uTime*.004),1.6);
 float broad=nightFBM(p),shape=nightFBM(p*1.62+vec3(4.8,2.9,2.7));
 float cloud=smoothstep(.455,.715,broad*.66+shape*.34);
 cloud*=smoothstep(-.025,.095,h);
 float thin=smoothstep(.55,.76,nightFBM(vec3(uv*4.1+vec2(-uTime*.004,uTime*.002),8.4)))*.26*smoothstep(0.,.2,h);
 float halo=exp(-dm*12.),wide=exp(-dm*3.8);
 sky+=vec3(.085,.12,.19)*halo+vec3(.006,.011,.023)*wide;
 // The crater pattern is evaluated on the disc itself, not a glowing ball.
 float disc=1.-smoothstep(.0225,.0255,dm);
 vec3 moonQ=(D-L)*74.;
 float maria=noise(moonQ*2.15+vec3(7.,3.,8.))*.54+noise(moonQ*5.5)*.30+noise(moonQ*16.)*.16;
 float crust=.59+.33*maria- .29*smoothstep(.43,.72,noise(moonQ*3.1));
 vec3 moon=vec3(.98,.955,.86)*crust*1.42;
 sky=mix(sky,moon,disc);
 float lit=pow(toMoon,14.)*.23+halo*.58;
 float edge=smoothstep(.05,.42,cloud)*(1.-smoothstep(.48,.80,cloud));
 vec3 cloudColour=vec3(.012,.025,.054)+vec3(.12,.15,.20)*horizon.x+vec3(.20,.26,.35)*lit*(.35+.65*edge);
 sky=mix(sky,cloudColour,cloud*.87);sky=mix(sky,vec3(.026,.044,.078)+vec3(.12,.16,.23)*lit,thin);
 return sky;
}
float lampGlow(vec3 position,vec3 ray,float depth,float radius){
 vec3 d=position-uEye;float t=dot(d,ray);
 if(t<0.||t>depth+.20)return 0.;
 vec3 miss=d-ray*t;return exp(-dot(miss,miss)/(radius*radius));
}
vec3 nightSurface(vec3 N,vec3 V,vec3 L){
 vec3 p=vPos;float m=vMat;
 if(abs(m-32.)<.4)return pow(aces(nightSky(-V,L)),vec3(1./2.2));
 float coarse=noise(p*.91),grain=noise(p*19.),fine=noise(p*76.),detail=noise(p*148.);
 vec3 base=pow(max(vColour,vec3(.009)),vec3(2.12));
 float rough=.87,bump=.13,metal=0.;
 float flicker=.92+.065*sin(uTime*6.8+p.x*.6)+.035*sin(uTime*12.3+p.z);
 if(abs(m-8.)<.4)return pow(aces(vec3(5.5,2.38,.59)*pow(vColour,vec3(.72))*flicker),vec3(1./2.2));
 float farView=smoothstep(12.,30.,length(uEye-p));
 if(abs(m-38.)<.4){
  float y=length(uEye-p);
  vec3 c=pow(vColour,vec3(1.4))*vec3(1.52,.95,.49);
  float haze=1.-exp(-pow(y*.010,1.33));
  return mix(pow(aces(c*(.87+.16*coarse)),vec3(1./2.2)),uFog,haze*.86);
 }
 if(abs(m-33.)<.4||abs(m-42.)<.4){
  vec2 uv=abs(N.y)>.7?p.xz:vec2(abs(N.z)>.6?p.x:p.z,p.y);
  vec2 size=abs(m-42.)<.4?vec2(.48,.24):vec2(.68,.26);
  vec2 q=uv/size;q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q);
  float edge=smoothstep(.017,.065,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  float brick=hash(vec3(floor(q),.9));float streak=noise(p*vec3(2.8,.52,2.8));
  float crack=smoothstep(.69,.84,noise(p*39.));
  base*=mix(.52,.83+.22*brick,edge)*(.71+.22*streak+.16*grain+.095*fine);
  base=mix(base,base*.68,crack*.28);
  rough=abs(m-42.)<.4?mix(.89,.37+.16*grain,edge):.94;bump=.23;
 }else if(abs(m-34.)<.4||abs(m-41.)<.4){
  float strata=noise(p*vec3(3.,11.,3.)),wear=noise(p*.62),chips=noise(p*42.);
  base*=.65+.24*strata+.21*wear+.13*chips+.06*fine;rough=.94;bump=.27;
 }else if(abs(m-35.)<.4){
  float fibres=sin(p.x*109.+sin(p.z*16.)*.62)*sin(p.z*124.);
  base*=.80+.14*fibres+.10*grain+.055*fine;rough=.97;bump=.20;
 }else if(abs(m-36.)<.4){
  float turn=noise(p*vec3(2.4,76.,2.4)),pore=smoothstep(.60,.90,fine);
  base*=.69+.23*turn+.17*grain+.08*detail;rough=.79+.12*turn;bump=.23;
  base=mix(base,base*vec3(.71,.55,.42),pore*.35);
 }else if(abs(m-37.)<.4){
  vec3 q=p*vec3(2.,36.,55.);if(abs(N.x)>.65)q=p*vec3(39.,30.,2.);
  float lines=noise(q+vec3(0.,noise(p*2.8)*2.3,0.)),fib=noise(q*2.4);
  base*=.61+.44*lines+.14*fib+.10*grain;rough=.77;bump=.18;
 }else if(abs(m-39.)<.4){base*=.75+.36*grain;rough=.65;bump=.08;}
 else if(abs(m-40.)<.4){
  // Canal and oil have real moving surface reflections. Narrow ripples
  // break the moon's reflection into a long, broken streak.
  rough=.095;bump=.008;
  if(p.y< -2.){
   float a=sin(p.z*11.3+p.x*4.1+uTime*.97),b=sin(p.x*6.4-p.z*16.7-uTime*.73);
   N=normalize(N+vec3(.028*a,.0,.067*b));
   vec3 R=reflect(-V,N);
   float sheen=pow(max(dot(R,L),0.),145.)+pow(max(dot(R,L),0.),38.)*.17;
   float ripple=.82+.18*sin(p.z*36.+sin(p.x*12.)*1.8-uTime*.65)*sin(p.x*17.+uTime*.41);vec3 refl=nightSky(R,L)*.68*ripple+vec3(.44,.55,.76)*sheen;
   float r=mix(.55,.89,pow(1.-max(dot(N,V),0.),3.));
   vec3 shade=pow(aces(refl*r+vec3(.012,.018,.025)),vec3(1./2.2));
   return mix(shade,uFog,1.-exp(-pow(length(uEye-p)*.011,1.35)));
  }
  base*=.24;
 }
 base*=.86+.17*coarse+.08*grain;
 vec3 q=p*48.;float h=noise(q);vec3 g=vec3(noise(q+vec3(.22,0,0)),noise(q+vec3(0,.22,0)),noise(q+vec3(0,0,.22)))-h;
 N=normalize(N+(g-N*dot(g,N))*bump*(1.-farView*.72));
 vec3 F0=vec3(.039),R=reflect(-V,N);
 vec3 fresnel=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-max(dot(N,V),0.),5.);
 float sh=shadow();
 float ambient=.105+.17*max(N.y,0.)+.05*max(N.z,0.);
 // Balcony shadow is sharp only in the near courtyard. Distant structures
 // receive the same cool directional moonlight without an aliased shadow map.
 float nearShadow=mix(sh,1.,farView);
 vec3 radiance=base*(vec3(.20,.33,.57)*ambient+vec3(.015,.023,.042));
 radiance+=banquetLight(N,V,base,F0,metal,rough,L,vec3(.71,.95,1.44)*nearShadow);
 radiance+=fresnel*(vec3(.035,.053,.094)+vec3(.075,.115,.19)*max(R.y,0.));
 // These coordinates are the exact flames modelled by lamp().
 vec3 lamp1=vec3(.83,.79,-.05),lamp2=vec3(-.91,.59,-2.67),lamp3=vec3(4.51,.61,-2.76),lamp4=vec3(-4.44,.79,-.49);
 if(p.y>-1.5&&p.z>-5.2){
  vec3 d1=lamp1-p,d2=lamp2-p,d3=lamp3-p,d4=lamp4-p;
  vec3 warm=vec3(1.,.49,.19);
  radiance+=banquetLight(N,V,base,F0,metal,rough,normalize(d1),warm*8.0*flicker/(.64+dot(d1,d1)*.88));
  radiance+=banquetLight(N,V,base,F0,metal,rough,normalize(d2),warm*5.3*flicker/(.64+dot(d2,d2)*.93));
  radiance+=banquetLight(N,V,base,F0,metal,rough,normalize(d3),warm*4.8*flicker/(.64+dot(d3,d3)*.93));
  radiance+=banquetLight(N,V,base,F0,metal,rough,normalize(d4),warm*5.1*flicker/(.64+dot(d4,d4)*.93));
  // Grounding: worn plaster darkens directly beneath the vessels,
  // low stands and the edges of the woven reed surfaces.
  if(p.y<.085){
   float ao=exp(-dot(p.xz-vec2(5.61,-1.64),p.xz-vec2(5.61,-1.64))*3.4)
    +exp(-dot(p.xz-vec2(6.05,-.45),p.xz-vec2(6.05,-.45))*5.)
    +exp(-pow((p.x-1.23)/.45,4.)-pow((p.z-.22)/.35,4.));
   radiance*=1.-.48*clamp(ao,0.,1.);
  }
  float wall=exp(-pow((7.-abs(p.x))/.55,2.))*(1.-smoothstep(.01,.62,p.y));
  radiance*=1.-.30*wall;
 }
 // Soft warm spill along the processional way and palace facade.
 if(p.y<0.&&p.z<-8.){
  float avenue=exp(-pow((p.x-3.9)/5.5,2.))*.055;
  float royal=exp(-pow((p.x+20.)/15.,2.)-pow((p.z+48.)/13.,2.))*.089;
  radiance+=base*vec3(1.,.54,.24)*(avenue+royal)*(.32+.68*max(N.y,0.));
  if(abs(p.z+35.6)<9.&&abs(p.x-3.9)<12.){
   radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(1.31,-3.31,-35.6),11.);
   radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(6.49,-3.31,-35.6),11.);
  }
 }
 if(abs(m-39.)<.4)radiance+=base*vec3(.11,.18,.29)*max(dot(-N,L),0.);
 float depth=length(p-uEye);vec3 ray=(p-uEye)/max(depth,.001);
 float glow=lampGlow(lamp1,ray,depth,.24)*.37+lampGlow(lamp1,ray,depth,.72)*.046;
 glow+=lampGlow(lamp2,ray,depth,.18)*.24+lampGlow(lamp2,ray,depth,.57)*.034;
 glow+=lampGlow(lamp3,ray,depth,.17)*.20+lampGlow(lamp3,ray,depth,.53)*.028;
 glow+=lampGlow(lamp4,ray,depth,.16)*.15+lampGlow(lamp4,ray,depth,.49)*.025;
 radiance+=vec3(1.,.49,.18)*glow*flicker;
 float fog=1.-exp(-pow(depth*.0105,1.48));
 vec3 shade=pow(aces(radiance*1.17),vec3(1./2.2));
 return mix(shade,uFog,fog);
}
// Scribal room: matte hand-formed tablets, cut reed, worn cedar and
// a bright, physically separate court visible through the masonry opening.
vec3 scribalSurface(vec3 N,vec3 V,vec3 L){
 vec3 p=vPos;float m=vMat;
 float metal=step(1.5,m)*(1.-step(5.5,m)),rough=.79,bump=.12;
 float coarse=noise(p*.88),grain=noise(p*22.),fine=noise(p*93.),speck=noise(p*173.);
 vec3 base=pow(max(vColour,vec3(.008)),vec3(2.05));
 base*=.85+.20*coarse+.11*grain+.08*fine;
 if(abs(m-8.)<.4){float f=.95+.05*sin(uTime*7.6+p.x);return pow(aces(vec3(3.1,1.38,.31)*pow(vColour,vec3(.6))*f),vec3(1./2.2));}
 if(abs(m-29.)<.4){
  float stain=noise(p*7.3),mineral=smoothstep(.67,.84,speck),pore=smoothstep(.68,.9,fine);
  base*=.68+.25*stain+.17*grain+.12*fine;
  base=mix(base,base*vec3(.53,.42,.31),pore*.54);
  base=mix(base,base*1.45,mineral*.48);
  rough=.88+.08*grain;bump=.22;
 }else if(abs(m-30.)<.4){
  float fibre=noise(p*vec3(56.,118.,52.));base*=.73+.39*fibre+.10*grain;rough=.79;bump=.12;
 }else if(abs(m-31.)<.4){
  float warp=sin(p.x*253.)*sin(p.z*215.);
  base*=.75+.19*warp+.16*grain;rough=.97;bump=.23;
 }else if(abs(m-7.)<.4){
  vec3 q=p*vec3(1.7,28.,43.);if(abs(N.x)>.65)q=p*vec3(28.,38.,1.6);
  float rings=noise(q+vec3(0.,noise(p*2.8)*2.,0.)),fibres=noise(q*2.4);
  base*=.58+.48*rings+.14*fibres+.10*grain;rough=.71;bump=.24;
 }else if(abs(m-1.)<.4){
  vec2 uv=abs(N.y)>.7?p.xz:vec2(abs(N.z)>.65?p.x:p.z,p.y);
  vec2 q=uv/vec2(.43,.215);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q);
  float edge=smoothstep(.012,.057,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  base*=mix(.40,.77+.43*hash(vec3(floor(q),.3)),edge);rough=mix(.96,.36+.16*grain,edge);bump=.16;
 }else if(abs(m-14.)<.4||abs(m-10.)<.4){
  float weather=noise(p*vec3(3.8,.66,3.8)),strata=noise(p*vec3(3.,13.,3.));
  base*=.66+.19*weather+.16*strata+.16*grain+.08*fine;
  base=mix(base,base*vec3(.74,.61,.49),smoothstep(.56,.84,weather)*.47);
  rough=.93;bump=.25;
 }else if(abs(m-6.)<.4){
  float lines=noise(p*vec3(3.,73.,3.));base*=.68+.23*lines+.16*grain;rough=.85;bump=.19;
 }else if(abs(m-19.)<.4){rough=.09;bump=.008;base*=.42;}
 if(metal>.5){metal=.91;rough=.35+.18*grain;bump=.13;base*=.75+.31*coarse;}
 vec3 q=p*48.;float h=noise(q);vec3 g=vec3(noise(q+vec3(.23,0,0)),noise(q+vec3(0,.23,0)),noise(q+vec3(0,0,.23)))-h;
 N=normalize(N+(g-N*dot(g,N))*bump);
 vec3 F0=mix(vec3(.038),base,metal),R=reflect(-V,N);
 vec3 fresnel=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-max(dot(N,V),0.),5.);
 float winT=(6.95-p.x)/max(L.x,.01);vec3 hit=p+winT*L;
 float opening=smoothstep(2.42,2.74,hit.y)*(1.-smoothstep(5.58,5.90,hit.y))*smoothstep(.77,1.16,hit.z)*(1.-smoothstep(10.2,10.55,hit.z))*step(0.,winT);
 float court=(1.-smoothstep(-9.5,-7.7,p.z));
 float key=(.10+.90*opening)*(1.-court);
 float sh=shadow();
 vec3 env=vec3(.053,.043,.033)+vec3(.14,.16,.19)*max(R.y,0.);
 env+=lightLobe(R,vec3(.75,.43,.51),mix(48.,5.,rough),vec3(2.35,1.83,1.12));
 env+=lightLobe(R,vec3(.12,.53,-.84),mix(35.,4.,rough),vec3(.66,.49,.26));
 float ambient=.095+.145*max(N.y,0.)+.06*max(N.z,0.);
 float floorAo=0.;
 for(int i=0;i<4;i++){
  float x=mod(float(i),2.)<.5?-2.43:2.40,z=float(i)<2.?2.00:-2.32;
  floorAo+=exp(-pow((p.x-x)/1.14,6.)-pow((p.z-z)/.80,6.));
 }
 float ao=(1.-.43*clamp(floorAo,0.,1.)*(1.-smoothstep(.03,.96,p.y)))*(1.-.22*exp(-pow((6.85-abs(p.x))/.69,2.))*(1.-smoothstep(.02,.75,p.y)));
 if(abs(p.y-1.13)<.055){
  float tbl=exp(-pow((mod(p.x+2.43,4.83)+.22)/.56,2.));ao*=1.-.15*tbl;
 }
 vec3 light=(1.-metal)*base*(vec3(.42,.49,.65)*ambient+vec3(.058,.033,.016));
 light+=env*fresnel*(.37+.63*sh);
 light+=banquetLamp(N,V,base,F0,metal,rough,vec3(6.5,4.6,5.6),11.);
 light+=banquetLight(N,V,base,F0,metal,rough,L,vec3(5.20,3.57,1.88)*sh*key);
 // Broad reflected light from the high palace windows beyond the doorway.
 light+=banquetLight(N,V,base,F0,metal,rough,normalize(vec3(.23,.63,.72)),vec3(2.25,1.59,.79)*court);
 light+=banquetLamp(N,V,base,F0,metal,rough,vec3(.3,4.6,-15.1),16.);
 light+=banquetLamp(N,V,base,F0,metal,rough,vec3(-5.96,2.76,-4.45),5.0);
 light+=banquetLamp(N,V,base,F0,metal,rough,vec3(5.50,2.76,-4.45),5.7);
 light*=ao*(.71+.29*smoothstep(.02,.75,p.y));
 float depth=length(uEye-p);vec3 ray=(p-uEye)/max(depth,.001);float shaft=0.;
 for(int j=0;j<7;j++){
   vec3 v=uEye+ray*(depth*(float(j)+.5)/7.);
   float t=(6.95-v.x)/max(L.x,.01);vec3 q=v+t*L;
   float a=smoothstep(2.43,2.72,q.y)*(1.-smoothstep(5.57,5.87,q.y))*smoothstep(1.10,1.35,q.z)*(1.-smoothstep(10.12,10.48,q.z));
   a*=smoothstep(0.,.5,t)*(1.-smoothstep(9.,12.,t));
   a*=1.-.94*max(exp(-pow((q.z-5.10)/.13,2.)),exp(-pow((q.z-9.20)/.13,2.)));
   shaft+=a;
 }
 light+=vec3(.88,.54,.24)*shaft*min(depth,13.)*.00095;
 float fog=1.-exp(-pow(depth*.0075,1.65));
 return mix(pow(aces(light*1.07),vec3(1./2.2)),uFog,fog);
}
// Sun-baked earth and fired, enamelled brick. A separate material family
// keeps the new Babylon environment isolated from all existing studies.
vec3 gateSurface(vec3 N,vec3 V,vec3 L){
 vec3 p=vPos;float m=vMat;
 float blue=1.-step(.4,abs(m-21.)),relief=1.-step(.4,abs(m-28.)),glaze=max(max(blue,relief),1.-step(.4,abs(m-22.)));
 float mud=1.-step(.4,abs(m-24.)),stone=1.-step(.4,abs(m-25.)),wood=1.-step(.4,abs(m-26.)),leaf=1.-step(.4,abs(m-27.));
 float cloud=noise(p*.48),wear=noise(p*3.7),fine=noise(p*37.),micro=noise(p*122.);
 vec3 base=pow(max(vColour,vec3(.008)),vec3(2.05));
 float rough=.79,bump=.16;
 base*=.83+.21*cloud+.13*wear+.09*fine;
 if(glaze>.5||mud>.5){
  // Project mortar courses consistently across the sculpted animal masonry.
  bool top=abs(N.y)>.73&&relief<.5;
  bool alongX=relief>.5?vPart>-2.5:abs(N.z)>=abs(N.x);
  vec2 uv=top?p.xz:vec2(alongX?p.x:p.z,p.y);
  float width=mud>.5?.57:.40,height=mud>.5?.26:.205;
  vec2 q=uv/vec2(width,height);
  q.y+=.017*noise(vec3(uv*.56,3.));q.x+=mod(floor(q.y),2.)*.5;
  vec2 f=fract(q);vec2 cell=floor(q);float id=hash(vec3(cell,alongX?.38:.89));
  float wx=.009+.008*noise(vec3(cell,.64)),wy=.012+.006*noise(vec3(cell,1.51));
  float X=min(f.x,1.-f.x),Y=min(f.y,1.-f.y);
  float grout=smoothstep(wx,wx+.031,X)*smoothstep(wy,wy+.037,Y);
  float fade=1.-smoothstep(29.,67.,length(uEye-p)); // suppress very distant high-frequency mortar aliasing
  float mortar=mix(1.,grout,fade);
  if(glaze>.5){
   float fired=.77+.28*id+.19*cloud+.17*wear;
   base*=fired;if(relief>.5)base*=.85+.15*max(N.z,abs(N.x));
   vec3 earth=base*.56+vec3(.007,.010,.014);
   if(blue>.5||relief>.5)base=mix(base,earth,(1.-mortar)*.94);
   else base=mix(base,base*.51,(1.-mortar)*.4);
   float edgeWear=(1.-smoothstep(.04,.12,min(X,Y)))*smoothstep(.60,.86,noise(p*16.))*fade;
   base=mix(base,vec3(.26,.19,.105),edgeWear*.32);
   // Fine pock marks and variation in the fired enamel.
   float pit=smoothstep(.69,.90,noise(p*66.));base*=1.-pit*.14;
   rough=mix(.75,.39+.17*id+.085*fine,mortar);bump=.16;
   vec3 tx=top?vec3(1.,0.,0.):alongX?vec3(1.,0.,0.):vec3(0.,0.,1.);
   vec3 ty=top?vec3(0.,0.,1.):vec3(0.,1.,0.);
   float ex=(1.-smoothstep(wx,wx+.042,X))*(f.x<.5?1.:-1.);
   float ey=(1.-smoothstep(wy,wy+.043,Y))*(f.y<.5?1.:-1.);
   if(relief<.5)N=normalize(N-(tx*ex+ty*ey)*.18*fade);
   // Faint dust accumulates at ground level and on horizontal ledges.
   float dust=(1.-smoothstep(.15,1.1,p.y))*(.35+.65*wear)+.10*max(N.y,0.)*cloud;
   base=mix(base,vec3(.20,.145,.09),clamp(dust*.55,0.,.52));rough+=dust*.15;
  }else{
   float erosion=noise(p*vec3(1.2,.37,1.2));
   float streaks=noise(p*vec3(8.,.48,8.));
   base*=.70+.25*id+.23*wear+.12*erosion+.11*streaks;
   base=mix(base,base*.56,1.-mortar);
   base=mix(base,vec3(.10,.064,.039),smoothstep(.61,.87,erosion*.48+streaks*.52)*.24);
   rough=.91;bump=.29;
  }
 }
 if(stone>.5){float chips=noise(p*22.),strata=noise(p*vec3(3.,15.,3.));base*=.58+.25*cloud+.28*strata+.18*chips;
  float fissure=noise(p*vec3(7.2,1.,6.9));base*=1.-.19*(1.-smoothstep(.008,.035,abs(fissure-.47)))*smoothstep(.56,.75,cloud);
  rough=.86;bump=.28;}
 if(wood>.5){float grain=noise(p*vec3(28.,2.3,22.));base*=.66+.61*grain;rough=.76;bump=.24;}
 if(leaf>.5){base*=.74+.42*wear;rough=.58;bump=.12;}
 vec3 q=p*42.;float h=noise(q);vec3 g=vec3(noise(q+vec3(.19,0.,0.)),noise(q+vec3(0.,.19,0.)),noise(q+vec3(0.,0.,.19)))-h;
 N=normalize(N+(g-N*dot(g,N))*bump);
 float sh=shadow(),nl=max(dot(N,L),0.),nv=max(dot(N,V),.02);
 vec3 H=normalize(V+L),R=reflect(-V,N);
 float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
 float a2=pow(rough,4.),D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)+.0001),k=pow(rough+1.,2.)*.125;
 float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
 vec3 F0=vec3(glaze>.5?.040:leaf>.5?.035:.038);
 vec3 F=F0+(1.-F0)*pow(1.-vh,5.),spec=F*D*G/max(.012,4.*nl*nv);
 // Cool sky bounce and warm sun, with a physically plausible glaze reflection.
 float upward=.27+.60*max(N.y,0.);
 vec3 ambient=mix(vec3(.22,.18,.15),vec3(.32,.42,.59),upward);
 vec3 env=mix(vec3(.11,.12,.16),vec3(.34,.44,.58),max(R.y,0.));
 env=mix(env,skyReflection(R,rough),uEnvReady*.74);
 env+=lightLobe(R,L,mix(66.,9.,rough),vec3(2.15,1.62,1.04));
 vec3 radiance=base*ambient*(.66+.30*sh);
 radiance+=(base*.318+spec)*vec3(3.55,2.46,1.38)*nl*sh;
 radiance+=env*(F0+(1.-F0)*pow(1.-nv,5.))*(glaze>.5?.34:.12);
 // Contact shading where the walls meet ground, and inside the gateway.
 float underWall=exp(-pow((9.05-abs(p.x))/.65,2.))*(1.-smoothstep(.04,.50,p.y));
 float threshold=exp(-pow(p.z/3.2,4.))*exp(-pow(p.x/2.6,8.));
 radiance*=1.-.39*underWall-.20*threshold;
 if(leaf>.5)radiance+=base*vec3(.32,.21,.055)*max(dot(-N,L),0.)*.7;
 float depth=length(uEye-p),fog=1.-exp(-pow(depth*.0125,1.55));
 vec3 shade=pow(aces(radiance*1.19),vec3(1./2.2));
 return mix(shade,uFog,fog);
}
// The audience chamber has its own physically informed material response.
// No other study's colours, lights or camera behaviour are changed.
float throneWindow(vec3 p,vec3 L){
 float T=(8.47-p.x)/L.x;
 vec3 q=p+L*T;
 float light=smoothstep(5.01,5.19,q.y)*(1.-smoothstep(7.52,7.73,q.y));
 float w=0.;
 for(int j=0;j<4;j++){
  float a=-6.35+float(j)*5.30,b=a+4.15;
  float f=smoothstep(a,a+.16,q.z)*(1.-smoothstep(b-.16,b,q.z));
  float bar=abs(fract((q.z-a)/1.0375+.5)-.5)*1.0375;
  w=max(w,f*smoothstep(.036,.098,bar));
 }
 // Aperture soft shadows cast by actual lattice bars.
 float h=1.-.68*max(exp(-pow((q.y-5.84)/.075,2.)),exp(-pow((q.y-6.85)/.075,2.)));
 return light*w*h*step(0.,T);
}
// Integrate the exact intersections of a camera ray with each light
// volume projected through the windows. Soft inner/outer intervals avoid
// stepping bands as the visitor orbits or changes the camera zoom.
vec2 roomInterval(float o,float d,float a,float b){
 float r=(abs(d)<.0001?(d<0.?-.0001:.0001):d);
 vec2 t=vec2((a-o)/r,(b-o)/r);
 return vec2(min(t.x,t.y),max(t.x,t.y));
}
float chamberLightBeam(vec3 origin,vec3 ray,vec3 L,float depth,float pad){
 vec2 xv=roomInterval(origin.x,ray.x,-5.0,8.47);
 float y=origin.y+(8.47-origin.x)*L.y/L.x;
 float z=origin.z+(8.47-origin.x)*L.z/L.x;
 float dy=ray.y-ray.x*L.y/L.x,dz=ray.z-ray.x*L.z/L.x;
 vec2 yv=roomInterval(y,dy,5.08-pad,7.65+pad);
 float val=0.;
 for(int j=0;j<5;j++){
  float a=j==0?-11.10:-6.35+float(j-1)*5.30,b=a+(j==0?3.60:4.15);
  vec2 zv=roomInterval(z,dz,a-pad,b+pad);
  float first=max(0.,max(xv.x,max(yv.x,zv.x)));
  float last=min(depth,min(xv.y,min(yv.y,zv.y)));
  val+=max(0.,last-first);
 }
 return val;
}
vec3 throneSurface(vec3 N,vec3 V,vec3 L){
 vec3 p=vPos;float m=vMat,depth=length(uEye-p);
 float broad=noise(p*.72),grain=noise(p*18.),fine=noise(p*68.),speck=noise(p*143.);
 vec3 base=pow(max(vColour,vec3(.01)),vec3(2.1));
 base*=.73+.33*broad+.17*grain+.11*fine;
 float rough=.78,metal=0.,bump=.15;
 bool glaze=abs(m-44.)<.4||abs(m-28.)<.4;
 if(glaze||abs(m-43.)<.4){
  // Surface courses have a stagger, weathered edges and speckled firing.
  vec2 uv=abs(N.y)>.70?p.xz:vec2(abs(N.z)>=abs(N.x)?p.x:p.z,p.y);
  if(abs(m-28.)<.4)uv=vec2(vPart>-2.5?p.x:p.z,p.y);
  vec2 q=uv/vec2(glaze?.413:.57,glaze?.216:.295);q.x+=mod(floor(q.y),2.)*.5;
  q.y+=.018*(noise(vec3(uv*.63,1.31))-.5);q.x+=.023*(noise(vec3(uv*.71,.27))-.5);
  vec2 f=fract(q);float edge=smoothstep(.012,.055,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  float brick=hash(vec3(floor(q),abs(N.x)>.65?1.2:.4));
  float mortar=1.-mix(1.,edge,1.-smoothstep(24.,38.,depth));
  base*=.67+.40*brick+.24*grain;
  float wear=noise(p*vec3(8.6,2.3,8.6)+noise(p*1.7)*3.3);
  float chips=smoothstep(.62,.84,wear)*smoothstep(.52,.85,noise(p*43.));
  base=mix(base,vec3(.23,.12,.055)*(.63+.58*fine),chips*(glaze?.74:.33));
  if(glaze){
   float en=noise(p*vec3(13.4,4.,13.4));
   float age=smoothstep(.61,.82,en*.64+noise(p*2.64)*.36);
   float mark=smoothstep(.58,.79,noise(p*33.));
   base=mix(base,vec3(.17,.087,.026),age*mark*.69);
   float crack=1.-smoothstep(.006,.021,abs(noise(p*8.7+noise(p*22.)*.72)-.50));
   base*=1.-crack*smoothstep(.53,.78,wear)*.27;
  }
  if(glaze){
   base=mix(base,base*vec3(.47,.45,.40)+vec3(.009,.009,.007),mortar*.82);
   rough=mix(.23+.22*brick+.12*fine,.95,mortar);bump=.25;
   vec3 tx=abs(N.y)>.7?vec3(1.,0.,0.):abs(N.z)>=abs(N.x)?vec3(1.,0.,0.):vec3(0.,0.,1.);
   vec3 ty=abs(N.y)>.7?vec3(0.,0.,1.):vec3(0.,1.,0.);
   float ex=(1.-smoothstep(.012,.074,min(f.x,1.-f.x)))*(f.x<.5?1.:-1.);
   float ey=(1.-smoothstep(.012,.074,min(f.y,1.-f.y)))*(f.y<.5?1.:-1.);
   N=normalize(N-(tx*ex+ty*ey)*.14*(1.-smoothstep(20.,38.,depth)));
   float chips=smoothstep(.67,.85,noise(p*47.))*(1.-edge);base=mix(base,vec3(.18,.108,.056),chips*.44);
  }else{
   base*=1.-mortar*.47;rough=.88;bump=.22;
   base*=.87+.19*noise(p*vec3(9.,.55,9.));
  }
 }else if(abs(m-45.)<.4){
  // Limestone and basalt with subtle fractures, strata, pores and worn corners.
  float strata=noise(p*vec3(2.4,14.,2.4)),vein=noise(p*vec3(5.9,1.7,6.8)+noise(p*7.)*.69);
  base*=.71+.26*strata+.17*grain;
  base*=1.-.19*(1.-smoothstep(.011,.047,abs(vein-.45)))*smoothstep(.45,.75,broad);
  float wear=noise(p*vec3(7.2,.9,6.9)),pore=smoothstep(.63,.91,speck);
  base*=.75+.35*wear+.15*grain-.13*pore;
  float scuff=smoothstep(.54,.78,noise(p*vec3(3.,35.,3.)));
  rough=.46+.34*wear+.11*grain;bump=.37;
  base*=1.-.11*scuff;
 }else if(abs(m-46.)<.4){
  vec3 q=p*vec3(28.,1.2,28.);
  if(abs(N.y)>.65)q=p*vec3(1.45,28.,38.);
  else if(abs(N.z)>.65&&p.y>8.4)q=p*vec3(1.6,34.,19.);
  float line=noise(q+noise(p*3.)*.9),fibre=noise(q*2.6);
  base*=.57+.53*line+.16*fibre;rough=.57+.17*grain;bump=.20;
 }else if(abs(m-47.)<.4){
  // Fine warp/weft structure and diffuse velvet sheen, subdued at distance.
  vec2 uv=abs(N.y)>.60?p.xz:vec2(abs(N.z)>.6?p.x:p.z,p.y);
  float pattern=sin(uv.x*179.)*sin(uv.y*191.);
  float visible=1.-smoothstep(7.,18.,depth);
  base*=.75+.14*pattern*visible+.24*grain+.11*broad;
  if(p.y>1.4&&p.z<-7.){
   float x=uv.x*8.0,y=uv.y*9.;
   float a=abs(fract(x+.5)-.5),b=abs(fract(y+.5)-.5);
   float motif=1.-smoothstep(.10,.15,abs(a+b-.40));
   float weave=sin((uv.x+uv.y)*44.)*sin((uv.x-uv.y)*49.);
   base=mix(base,base*vec3(2.0,1.48,.81),motif*.43+.07*weave);
  }
  rough=.91;bump=.11;
 }else if(abs(m-2.)<.4||abs(m-4.)<.4){
  // Hammered, gently tarnished precious metal; bronze has darker crevices.
  float patina=noise(p*6.3);
  metal=.92;rough=.26+.24*patina+.09*fine;bump=.22;
  base*=.76+.37*patina+.13*fine;
  if(abs(m-4.)<.4){
   float oxide=smoothstep(.55,.86,patina*.70+broad*.30);
   base=mix(base,vec3(.060,.075,.048),oxide*.48);rough+=oxide*.15;metal-=oxide*.17;
  }
  base*=1.-.12*smoothstep(.67,.90,speck);
 }
 if(abs(m-8.)<.4){
  float flicker=.91+.09*sin(uTime*8.5+p.z*3.1)+.08*sin(uTime*13.+p.x*2.);
  float t=max(0.,vPart);
  if(vPart<0.)return vec3(.95,.41,.12);
  float heat=1.-smoothstep(.17,.97,t);
  vec3 flame=mix(vec3(.96,.24,.025),vec3(1.0,.86,.39),pow(heat,.64));
  flame=mix(flame,vec3(.98,.48,.10),1.-smoothstep(0.,.13,t));
  return flame*flicker;
 }
 vec3 q=p*39.;float h=noise(q);
 vec3 gr=vec3(noise(q+vec3(.20,0,0)),noise(q+vec3(0,.20,0)),noise(q+vec3(0,0,.20)))-h;
 N=normalize(N+(gr-N*dot(gr,N))*bump);
 vec3 F0=mix(vec3(.039),base,metal),R=reflect(-V,N);
 vec3 fresnel=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-max(dot(N,V),0.),5.);
 float key=throneWindow(p,L),sh=shadow();
 // Broad window and candle reflections are coherent as the camera moves.
 vec3 env=vec3(.021,.017,.014)+vec3(.12,.135,.18)*max(R.y,0.);
 env+=lightLobe(R,vec3(.88,.40,.22),mix(40.,5.,rough),vec3(3.7,2.65,1.46));
 env+=lightLobe(R,vec3(-.24,.45,.86),mix(28.,4.,rough),vec3(.53,.40,.26));
 env+=lightLobe(R,vec3(-.83,.03,-.24),mix(42.,5.,rough),vec3(.62,.36,.16));
 float amb=.085+.105*max(N.y,0.)+.030*max(N.z,0.);
 vec3 radiance=base*(1.-metal)*(vec3(.33,.40,.57)*amb+vec3(.025,.014,.009));
 radiance+=env*fresnel*(.46+.54*sh);
 radiance+=banquetLight(N,V,base,F0,metal,rough,L,vec3(8.7,4.95,2.13)*(.025+.975*key)*(.20+.80*sh));
 // Broad reflected fill from the entrance, bright only on lit surfaces.
 radiance+=banquetLight(N,V,base,F0,metal,rough,normalize(vec3(-.22,.39,.90)),vec3(.71,.44,.26));
 // Lamp positions match the modelled bronze braziers and fire bowls.
 for(int j=0;j<3;j++){
  float x=j==2?2.55:4.55,y=j==2?2.22:j==0?1.65:1.31,z=j==2?-10.55:j==0?-4.4:3.45;
  float twinkle=.96+.06*sin(uTime*4.8+float(j)*2.5);
  float power=j==2?4.7:j==0?9.4:5.9;
  radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(-x,y,z),twinkle*power);
  radiance+=banquetLamp(N,V,base,F0,metal,rough,vec3(x,y,z),twinkle*power*.92);
 }
 // Contact occlusion at the dais, walls, piers and the carved throne feet.
 float floor=1.-smoothstep(.05,.90,p.y);
 float pier=exp(-pow((abs(p.x)-6.15)/.88,6.))*exp(-pow((mod(p.z+10.6+2.92,5.85)-2.92)/1.0,6.));
 float stepAO=exp(-pow((p.z+5.0)/.68,2.))*(1.-smoothstep(3.4,4.45,abs(p.x)));
 float wall=exp(-pow((8.43-abs(p.x))/.75,2.));
 float under=exp(-pow(p.x/1.25,4.)-pow((p.z+9.05)/1.11,4.))*(1.-smoothstep(1.22,1.70,p.y))*smoothstep(1.10,1.21,p.y);
 radiance*=1.-.52*floor*max(max(pier,wall),stepAO)-.61*under;
 if(abs(m-47.)<.4)radiance+=base*vec3(.14,.10,.08)*pow(1.-max(dot(N,V),0.),2.);
 // Analytic volumetric ray intersections with the actual open window bays.
 vec3 ray=(p-uEye)/max(depth,.001);
 float shaft=chamberLightBeam(uEye,ray,L,depth,.17)*.26+
             chamberLightBeam(uEye,ray,L,depth,0.)*.49+
             chamberLightBeam(uEye,ray,L,depth,-.17)*.25;
 radiance+=vec3(.91,.51,.22)*shaft*.0168*(.95+.10*noise(p*.44));
 float glow=0.;
 for(int j=0;j<3;j++){
  float x=j==2?2.55:4.55,y=j==2?2.36:j==0?1.84:1.52,z=j==2?-10.55:j==0?-4.4:3.45;
  for(int k=0;k<2;k++){
   vec3 a=vec3(k==0?-x:x,y,z)-uEye;float at=dot(a,ray);float d2=dot(a-ray*at,a-ray*at);
   glow+=exp(-d2*9.5)*smoothstep(0.,.1,at)*(1.-smoothstep(depth-.30,depth+.15,at))*.085;
  }
 }
 radiance+=vec3(1.0,.29,.051)*glow*1.28;
 float haze=1.-exp(-pow(depth*.0091,1.52));
 return mix(pow(aces(radiance*1.11),vec3(1./2.2)),uFog,haze);
}

// Dream scene: photographic sky mapped to an actual inward-facing dome.
// Angular mapping keeps the clouds in world space as the camera orbits.
vec3 dreamSky(vec3 D){
 float h=clamp(D.y,0.,1.);
 float az=acos(clamp(dot(normalize(D.xz+vec2(.00001)),normalize(vec2(-.72,-.69))),-1.,1.))/3.14159;
 vec2 uv=vec2(.025+.95*az,.075+(1.-pow(h,.68))*.77);
 vec3 tex=texture2D(uEnv,uv).rgb;
 float l=dot(tex,vec3(.2126,.7152,.0722));
 vec3 cool=mix(vec3(.048,.077,.14),vec3(.32,.40,.53),pow(l,.88));
 float glow=smoothstep(.51,.88,l)*(.58+.42*pow(max(dot(D,normalize(vec3(-.51,.46,-.76))),0.),3.));
 vec3 clouds=mix(cool,tex*vec3(.96,.89,.78),.28)+vec3(.55,.32,.12)*glow;
 vec3 fallback=mix(vec3(.40,.39,.39),vec3(.07,.11,.19),smoothstep(.0,.82,h));
 clouds=mix(fallback,clouds,uEnvReady);
 float horizon=1.-smoothstep(-.018,.19,D.y);
 vec3 haze=mix(uFog,vec3(.41,.365,.31),glow*.44);
 vec3 dark=mix(clouds,haze,horizon*.80);
 if(uKingdom>.5){
  // The cloud texture retains its angular mapping while its atmosphere changes.
  float gap=smoothstep(.25,.87,l);
  vec3 day=mix(vec3(.22,.35,.50),vec3(.71,.75,.73),pow(l,.66));
  day=mix(day,tex*vec3(1.08,1.02,.93),.36);
  float light=pow(max(dot(D,normalize(vec3(-.70,.39,-.60))),0.),7.);
  day+=vec3(.34,.21,.055)*gap+vec3(.28,.15,.035)*light;
  vec3 horizonDay=mix(vec3(.73,.64,.47),vec3(.62,.67,.71),smoothstep(0.,1.,az));
  day=mix(day,horizonDay,horizon*.73);
  vec3 storm=pow(max(dark,vec3(.001)),vec3(1.23))*vec3(.86,.93,1.07);
  float rays=pow(max(dot(D,normalize(vec3(-.68,.46,-.59))),0.),9.);
  day+=vec3(.30,.14,.045)*rays*gap;
  return mix(storm,clamp(day,0.,1.),uDawn);
 }
 return dark;
}
float dustBall(vec3 ray,float dist,vec3 c,vec3 size,float age,float strength){
 float along=clamp(dot(c-uEye,ray),0.,dist);
 vec3 point=uEye+ray*along;
 vec3 q=(point-c)/size;
 float r=dot(q,q);
 if(r>5.6)return 0.;
 float turbulence=noise(point*.89+vec3(age*1.6,.21*age,age*.16));
 float wisp=noise(point*2.6+vec3(age*3.1,-age*.53,0.));
 return exp(-r*1.45)*(.19+.81*turbulence)*(.45+.55*wisp)*strength;
}
vec3 kStoneCentre(float t){return uStoneCentre;}
// Optical emission and participating media in the atmospheric wake. A ray
// first intersects a tapered turbulent volume, then integrates a short local
// segment with front-to-back extinction. This gives actual parallax and depth
// occlusion at every camera angle, rather than a screen-space flame decal.
vec3 meteorWake(vec3 ray,float dist,vec3 background){
 float t=uSequence,age=max(0.,t-${IMPACT.toFixed(2)});
 if(t<${STONE_START.toFixed(2)}||age>2.6)return background;
 float q=clamp((t-${STONE_START.toFixed(2)})/(${IMPACT.toFixed(2)}-${STONE_START.toFixed(2)}),0.,1.);
 float entry=smoothstep(0.,.14,q),hot=entry*(1.-smoothstep(.04,.55,age));
 float rem=entry*(1.-smoothstep(.42,2.6,age));
 vec3 axis=-normalize(uMeteorDir),origin=uStoneCentre+axis*.27;
 float lengthTail=7.+q*23.+age*3.5;
 vec3 rel=uEye-origin;
 float b=dot(ray,axis),c=dot(rel,ray),d=dot(rel,axis);
 float den=max(.001,1.-b*b);
 float s=clamp((b*d-c)/den,0.,dist);
 float along=clamp(d+b*s,0.,lengthTail);
 // Endpoint clamping is important when viewed from directly behind the stone.
 s=clamp(dot(origin+axis*along-uEye,ray),0.,dist);
 along=clamp(dot(uEye+ray*s-origin,axis),0.,lengthTail);
 vec3 nearest=origin+axis*along;
 vec3 perp=uEye+ray*s-nearest;
 float width=.70+along*.112+age*.90;
 float radius=width*2.5;
 float offset=dot(perp,perp);
 float headT=clamp(dot(uStoneCentre-uEye,ray),0.,dist);
 float headD=length(uEye+ray*headT-uStoneCentre);
 float visibility=smoothstep(0.,.3,headT)*(1.-smoothstep(dist-.12,dist+.3,headT));
 float halo=(exp(-headD*headD*.75)*.33+exp(-headD*headD*.075)*.095)*hot*visibility;
 vec3 nose=uStoneCentre-axis*.20;
 float noseT=clamp(dot(nose-uEye,ray),0.,dist);
 vec3 noseVec=uEye+ray*noseT-nose;
 float noseD=length(noseVec),noseFacing=dot(normalize(noseVec+vec3(.0001)),axis);
 float shock=exp(-pow((noseD-.82)*4.5,2.))*smoothstep(.2,.85,-noseFacing)*hot*(1.-smoothstep(dist-.03,dist+.16,noseT));

 vec3 colour=background;
 if(offset<radius*radius&&s>0.001&&rem>.001){
  float chord=sqrt(max(0.,radius*radius-offset))/max(.23,sqrt(den));
  float lo=max(0.,s-chord),hi=min(dist,s+chord),ds=max(0.,hi-lo)/9.;
  vec3 emit=vec3(0.);float trans=1.;
  for(int j=0;j<9;j++){
   float z=lo+(float(j)+.5)*ds;
   vec3 p=uEye+ray*z,delta=p-origin;float ax=dot(delta,axis);
   if(ax>-.35&&ax<lengthTail){
    float endFade=(1.-smoothstep(lengthTail*.55,lengthTail,ax))*smoothstep(-.35,.45,ax);
    float w=.66+max(0.,ax)*.12+age*.90;
    vec3 off=delta-axis*ax;
    vec3 coord=p*vec3(.84,1.07,.84)+axis*(t*4.);
    float n=noise(coord*.69)*.57+noise(coord*1.92)*.28+noise(coord*4.3)*.15;
    float swirl=noise(p*3.4+t*vec3(1.8,2.4,-.45));
    vec3 curl=vec3(noise(coord*.54+4.1),noise(coord*.54+9.7),noise(coord*.54-3.3))-.5;
    off+=curl*w*.77;
    float envelope=exp(-dot(off,off)/(w*w)*1.25);
    float filaments=pow(max(0.,n-.14)*1.16,1.8);
    float density=envelope*filaments*endFade*rem*2.65;
    float heat=exp(-max(ax,0.)*.20)*exp(-dot(off,off)/(.24+w*w*.33))*hot*(.33+1.02*swirl);
    float rgbHeat=clamp(heat*2.2,0.,1.);
    vec3 smoke=mix(vec3(.075,.067,.067),vec3(.43,.34,.27),n);
    vec3 fire=mix(vec3(1.0,.17,.018),vec3(1.75,1.12,.61),rgbHeat);
    float extinct=density*(.67+.38*age);
    float opacity=1.-exp(-extinct*ds);
    emit+=trans*(smoke*opacity+fire*heat*ds*.52);
    trans*=1.-opacity;
   }
  }
  colour=colour*trans+emit;
 }
 // Bloom-like scattering from the compressed air surrounding the hot front.
 colour+=vec3(1.,.43,.13)*halo+vec3(1.,.69,.29)*shock*.13;
 return clamp(colour,0.,1.);
}
vec3 meteorLight(vec3 p,vec3 N){
 float t=uSequence,age=t-${IMPACT.toFixed(2)};
 if(t<${STONE_START.toFixed(2)}||age>.85)return vec3(0.);
 vec3 d=uStoneCentre-p;float r=dot(d,d);
 float f=smoothstep(${STONE_START.toFixed(2)},${(STONE_START+.65).toFixed(2)},t)*(1.-smoothstep(.04,.85,max(age,0.)));
 float pulse=age>=0.?1.+3.*exp(-age*8.):1.;
 return vec3(1.,.35,.075)*f*pulse*(.25+.75*max(0.,dot(N,normalize(d))))*min(1.35,6.0/(r+1.4));
}
vec3 impactVolume(vec3 ray,float dist,vec3 background,float age){
 if(age<0.||age>7.5)return background;
 float fade=smoothstep(0.,.20,age)*(1.-smoothstep(4.65,7.5,age));
 if(fade<.001)return background;
 float rise=1.-exp(-age*.67),spread=1.-exp(-age*.65);
 // Advancing, boiling dense ground-hugging dust, pushed westwards by the wind.
 vec3 c=vec3(.75-age*.94,.82+rise*2.7,.44);
 vec3 dimensions=vec3(1.2+spread*10.+age*.53,.58+rise*4.60,1.15+spread*7.3);
 vec3 o=(uEye-c)/dimensions,dir=ray/dimensions;
 float A=dot(dir,dir),B=dot(dir,o),C=dot(o,o)-2.15;
 float disc=B*B-A*C;
 if(disc<0.)return background;
 float l=max(0.,(-B-sqrt(disc))/A),h=min(dist,(-B+sqrt(disc))/A);
 if(h<=l)return background;
 float ds=(h-l)/11.;
 vec3 accum=vec3(0.);float trans=1.;
 for(int i=0;i<11;i++){
  float z=l+(float(i)+.5)*ds;vec3 p=uEye+ray*z;
  vec3 v=(p-c)/dimensions;
  // Nested turbulence: rolling curls are resolved against the lit edges,
  // fine dust is carried along the same expanding flow.
  vec3 flow=vec3(p.x*.71+age*.76,p.y*1.18-age*.84,p.z*.76);
  float broad=noise(flow*.66),med=noise(flow*1.72+vec3(3.8,1.7,7.1)),fine=noise(flow*4.15);
  float densityNoise=broad*.61+med*.27+fine*.12;
  float shape=1.-smoothstep(.18,1.35,dot(v,v)+(.48-densityNoise)*1.30);
  float vortices=smoothstep(.18,.67,densityNoise);
  float lower=1.-smoothstep(.14,1.1,max(v.y,0.));
  float density=shape*vortices*fade*(.80+.85*lower)*(1.-smoothstep(4.5,7.5,age)*.4);
  float lightNoise=noise(flow*.66+vec3(-.26,.34,.14));
  float shadow=clamp(.38+(densityNoise-lightNoise)*2.9+.24*v.y,0.,1.);
  vec3 dustColour=mix(vec3(.19,.18,.165),vec3(.55,.45,.35),shadow);
  float heat=exp(-age*2.8)*exp(-dot(p-vec3(1.08,1.4,.61),p-vec3(1.08,1.4,.61))*.27);
  dustColour+=vec3(.8,.24,.035)*heat;
  float alpha=1.-exp(-density*ds*.68);
  accum+=trans*dustColour*alpha;trans*=1.-alpha;
 }
 return background*trans+accum;
}
vec3 kingdomDust(vec3 ray,float dist,vec3 colour){
 if(uKingdom<.5)return colour;
 float t=uSequence,a=0.,age=max(0.,t-${IMPACT.toFixed(2)});
 if(t>=${STONE_START.toFixed(2)}&&t<${IMPACT.toFixed(2)}&&uEye.y>7.){
  float cloud=dustBall(ray,dist,vec3(28.,34.,-8.),vec3(17.,4.0,8.),t*.15,.45);
  cloud+=dustBall(ray,dist,vec3(20.,24.,-8.5),vec3(17.,3.5,9.5),t*.15,.40);
  colour=mix(colour,vec3(.28,.29,.32),clamp(cloud*.7,0.,.34));
 }
 if(t>=${IMPACT.toFixed(2)}&&t<${(GROWTH_START+.4).toFixed(2)}){
  float strength=smoothstep(0.,.25,age)*(1.-smoothstep(4.8,7.6,age));
  // Low expanding impact skirt and vertically billowing columns.
  vec3 c=vec3(.7-age*1.05,.78+age*.24,.38);
  a+=dustBall(ray,dist,c,vec3(1.40+age*2.8,.48+age*.30,1.2+age*1.8),age,2.05*strength);
  float first=smoothstep(.025,.23,age)*(1.-smoothstep(.55,1.85,age));
  a+=dustBall(ray,dist,vec3(.84-age*.62,1.1+age*.64,.45),vec3(1.50+age*3.1,.60+age*1.74,1.15+age*2.25),age+4.1,3.15*first);
  float plane=clamp((.64-uEye.y)/(abs(ray.y)>.025?ray.y:-.025),0.,dist);
  vec3 q=uEye+ray*plane;
  float ring=exp(-pow((length(q.xz-vec2(.84,.45))-(.35+age*5.2))/(.45+age*.45),2.));
  a+=ring*noise(q*1.9+vec3(age*2.6,0.,0.))*first*.78;
  a+=dustBall(ray,dist,vec3(-age*1.8,1.2+age*.90,-.20),vec3(1.5+age*1.62,.95+age*.82,1.0+age*.65),age+.7,1.18*strength);
  a+=dustBall(ray,dist,vec3(-age*3.2,1.6+age*.52,-.4),vec3(.8+age*2.13,.6+age*.42,1.5+age*.50),age+1.8,.67*strength);
 }
 if(t>=${GROWTH_START.toFixed(2)}&&t<${(GROWTH_END+1.7).toFixed(2)}){
  float g=uGrowth,young=t-${GROWTH_START.toFixed(2)};
  float strength=smoothstep(0.,.55,young)*(1.-smoothstep(5.9,8.,young));
  // Rock grows through a radial cloud of disturbed earth. Warm sunlight
  // illuminates suspended dust along the base.
  a+=dustBall(ray,dist,vec3(-2.-g*10.,.7+g*4.8,2.+g*15.),vec3(2.+g*47.,.75+g*3.6,1.5+g*14.),young*.7,2.05*strength);
  a+=dustBall(ray,dist,vec3(2.+g*12.,.8+g*4.2,-2.+g*11.),vec3(1.8+g*25.,.8+g*6.4,1.+g*15.),young*.6,1.55*strength);
 }
 vec3 fog=mix(vec3(.34,.31,.28),vec3(.68,.56,.39),uDawn);
 float opacity=1.-exp(-a);
 vec3 graded=mix(colour,fog,clamp(opacity,0.,.77));
 if(t>=${IMPACT.toFixed(2)}&&t<${GROWTH_START.toFixed(2)})graded=impactVolume(ray,dist,graded,age);
 return meteorWake(ray,dist,graded);
}
vec3 dreamFog(vec3 p,vec3 colour,float hero){
 vec3 d=p-uEye;float dist=length(d);vec3 ray=normalize(d);
 // Height-based aerial perspective, with an irregular bank of low mist.
 float layer=exp(-max(0.,(p.y+uEye.y)*.5)*.23);
 float bank=.55+.45*noise(p*vec3(.081,.18,.081));
 float haze=1.-exp(-dist*(.0055+.033*layer*bank)*(1.-hero*.54)*(1.-uDawn*.46));
 vec3 fog=mix(uFog,dreamSky(vec3(ray.x,max(.018,ray.y),ray.z)) , .46);
 vec3 graded=mix(colour,fog,clamp(haze,0.,hero>.5?.13:.94));
 if(uKingdom>.5){vec3 storm=pow(max(graded,vec3(.001)),vec3(1.15))*vec3(.91,.96,1.035);graded=mix(storm,graded,uDawn);}
 return kingdomDust(ray,dist,graded);
}
vec3 rockTexture(vec3 p,vec3 n,float scale){
 vec3 w=pow(abs(n),vec3(4.));w/=max(.001,w.x+w.y+w.z);
 vec3 q=p*scale+vec3(noise(p*.17)*.34);
 vec3 tex=texture2D(uRockTex,q.yz).rgb*w.x+texture2D(uRockTex,q.xz).rgb*w.y+texture2D(uRockTex,q.xy).rgb*w.z;
 return tex;
}
vec3 dreamSurface(vec3 N,vec3 V,vec3 L){
 vec3 p=vPos;float depth=length(uEye-p);
 if(vMat>49.5&&vMat<50.5)return kingdomDust(-V,depth,dreamSky(-V));
 float broad=noise(p*vec3(.77,.66,.77)),detail=noise(p*12.),grain=noise(p*45.),fine=noise(p*114.);
 vec3 base=pow(max(vColour,vec3(.01)),vec3(2.05));
 float nearView=1.-smoothstep(13.,55.,depth);
 float strata=noise(p*vec3(3.8,13.6,3.8)),stone=step(48.5,vMat);
 // Warped fissures, interspersed silt, fine mineral flecks and erosion.
 vec3 warp=vec3(noise(p*3.+.18),noise(p*3.+4.13),noise(p*3.+8.77));
 float fissure=(1.-smoothstep(.006,.028,abs(noise(p*vec3(3.8,1.8,4.7)+warp*1.32)-.49)))*smoothstep(.37,.67,noise(p*.9));
 float microcrack=(1.-smoothstep(.005,.019,abs(noise(p*7.8+warp*.76)-.46)))*smoothstep(.42,.72,noise(p*2.4));
 float dust= smoothstep(.25,.75,broad)*(.7+.3*detail);
 base*=.64+.41*broad+.22*detail+.18*strata+.12*grain-.29*fissure*nearView-.15*microcrack*nearView;
 base=mix(base,base*vec3(1.31,1.13,.88),dust*.38*(1.-stone*.6));
 base*=1.-.20*smoothstep(.62,.88,fine)*nearView;
 if(uKingdom>.5&&uRockReady>.5){
  vec3 tex=rockTexture(p,N,stone>.5?1.15:.73);
  float detailWeight=mix(.46,.80,nearView);
  base=mix(base,base*pow(max(tex,vec3(.03))/.49,vec3(1.92)),detailWeight);
 }
 vec3 q=p*37.;float g=noise(q);
 vec3 bump=vec3(noise(q+vec3(.21,0,0)),noise(q+vec3(0,.21,0)),noise(q+vec3(0,0,.21)))-g;
 N=normalize(N+(bump-N*dot(bump,N))*(.42+.16*stone)*nearView);
 float sh=mix(shadow(),1.,smoothstep(9.,17.,length(p.xz)));
 float nl=max(dot(N,L),0.),nv=max(dot(N,V),0.);
 float ao=exp(-pow(p.x/1.45,4.)-pow(p.z/.76,4.))*(1.-smoothstep(.64,.94,p.y))*(1.-uDawn);
 vec3 radiance=base*(mix(vec3(.18,.27,.43),vec3(.44,.49,.53),uDawn)*(.62+.38*max(N.y,0.))+mix(vec3(.79,.53,.30),vec3(2.10,1.53,.91),uDawn)*nl*sh);
 if(uKingdom>.5&&uSequence>=${STONE_START.toFixed(2)}&&uSequence<${(GROWTH_START+.6).toFixed(2)}){
  vec3 c=kStoneCentre(uSequence);
  float contact=exp(-dot((p.xz-c.xz)/vec2(.85,.64),(p.xz-c.xz)/vec2(.85,.64)))*exp(-max(p.y-.65,0.)*8.)*(1.-smoothstep(.95,4.,c.y));
  ao=max(ao,contact*(1.-smoothstep(${GROWTH_START.toFixed(2)},${(GROWTH_START+.6).toFixed(2)},uSequence))*.92);
  float impactAge=max(0.,uSequence-${IMPACT.toFixed(2)});
  float ring=exp(-pow((length(p.xz-vec2(.8,.4))-impactAge*6.5)/(.5+impactAge*.85),2.))*smoothstep(0.,.08,impactAge)*(1.-smoothstep(.5,1.65,impactAge));
  radiance=mix(radiance,radiance*1.25+vec3(.08,.052,.029),ring*.53);
 }
 radiance*=1.-ao*.68;
 if(uKingdom>.5)radiance+=base*meteorLight(p,N)*3.4;
 vec3 R=reflect(-V,N);
 float rim=pow(1.-nv,4.);
 radiance+=vec3(.039,.055,.083)*rim*(.12+.44*stone)*(.67+.33*detail);
 radiance+=vec3(.09,.067,.043)*pow(max(dot(R,L),0.),11.)*.25*sh;
 vec3 shade=pow(aces(radiance*1.24),vec3(1./2.2));
 return dreamFog(p,shade,0.);
}

vec3 kingdomRock(vec3 N,vec3 V,vec3 L){
 float stone=vMat<51.5?1.:0.;vec3 p=vOriginal;float depth=length(uEye-vPos);
 // Multi-scale strata, weathered scree, shadowed cracks and exposed rock faces.
 float broad=noise(p*.20),strata=noise(p*vec3(.22,1.87,.27)+noise(p*.13)*2.1);
 float grains=noise(p*9.7),fine=noise(p*46.);
 float n1=noise(p*vec3(.72,3.8,.74)+noise(p*.37)*1.08);
 float seam=(1.-smoothstep(.008,.055,abs(n1-.48)))*smoothstep(.31,.74,broad);
 float veins=noise(p*vec3(1.,4.4,1.5)+noise(p*.71)*.8);
 float ledge=smoothstep(.48,.75,veins);
 vec3 base=pow(max(vColour,vec3(.01)),vec3(2.05));
 base*=.64+.30*strata+.25*broad+.18*grains+.07*fine-.26*seam;
 if(uRockReady>.5){
  vec3 rgb=rockTexture(p,N,stone>.5?1.14:.36);
  vec3 rgbFine=rockTexture(p+vec3(.3,1.7,.5),N,stone>.5?2.65:1.20);
  vec3 material=mix(rgb,rgbFine,.25);
  base=mix(base,pow(max(material,vec3(.02)),vec3(2.05))*(.48+.42*broad)*(stone>.5?1.:clamp(length(vColour)*1.4,.30,1.0)),stone>.5?.86:.55);
 }
 base=mix(base,base*vec3(1.13,1.08,.91),ledge*.30);
 if(stone<.5){
  float dirt=(1.-smoothstep(3.,16.,p.y))*smoothstep(.45,.84,N.y)*smoothstep(.53,.82,broad);
  base=mix(base,vec3(.088,.096,.048),dirt*.43);
  // Layered sediment and broken scree, with irregular angles across exposed cliffs.
  float layer=noise(p*vec3(.42,2.95,.47)+vec3(p.y*.12,noise(p*.31)*2.2,p.x*.08));
  float rockFace=noise(p*vec3(1.24,.36,1.12)+noise(p*.19)*2.2);
  float exposed=(1.-smoothstep(.24,.85,N.y));
  base*=.40+.48*rockFace+.37*layer+.12*noise(p*3.7);
  base*=1.-.29*smoothstep(.22,.62,exposed)*(1.-smoothstep(.08,.30,layer));
  base=mix(base,base*vec3(.75,.84,.91),smoothstep(.45,.83,rockFace)*.48);
  // Weathered limestone layers and broad contact shade in eroded valleys;
  // dark fissures are world-space rather than baked to a advancing mesh.
  float trench=smoothstep(.1,.54,rockFace)*(1.-smoothstep(.23,.5,N.y));
  base*=.82+.18*trench;
  float strataLine=sin(p.y*1.04+noise(p*.14)*4.+p.x*.085);
  base*=1.-.22*smoothstep(.68,.99,strataLine)*(1.-smoothstep(.57,.93,N.y));

 }
 vec3 q=p*(stone>.5?24.:5.4);float g=noise(q);
 vec3 bump=vec3(noise(q+vec3(.22,0,0)),noise(q+vec3(0,.22,0)),noise(q+vec3(0,0,.22)))-g;
 N=normalize(N+(bump-N*dot(bump,N))*(stone>.5?.72:.85));
 float key=max(0.,dot(N,L));
 float shade=stone>.5?shadow():mix(1.,shadow(),smoothstep(.96,1.,uGrowth));
 float rim=pow(1.-max(0.,dot(N,V)),3.);
 vec3 amb=mix(vec3(.15,.21,.32),vec3(.13,.19,.29),uDawn);
 vec3 direct=mix(vec3(1.36,1.04,.72),vec3(2.18,1.51,.86),uDawn);
 vec3 light=base*(amb*(.31+.57*max(N.y,0.))+direct*key*shade*(stone>.5?.78:.91));
 light*=1.-.14*seam;
 light+=vec3(.043,.054,.067)*rim*(.38+.62*uDawn);
 if(stone>.5){
  float age=uSequence-${IMPACT.toFixed(2)};
  float heat=smoothstep(${STONE_START.toFixed(2)},${(STONE_START+.6).toFixed(2)},uSequence)*(1.-smoothstep(.05,.65,max(0.,age)));
  float facing=max(dot(N,normalize(uMeteorDir)),0.);
  float scorching=noise(p*7.6)*.62+noise(p*21.4)*.38;
  float crust=pow(max(0.,scorching-.30),1.65);
  // A dark stony core with heated fissures and a bright ablation edge.
  light*=1.-heat*.56;
  light+=vec3(2.0,.52,.069)*heat*(.30*crust+.75*pow(facing,3.)*crust+.30*rim);
  light+=vec3(1.8,.25,.035)*heat*seam*.85;
 }
 return dreamFog(vPos,pow(aces(light*1.13),vec3(1./2.2)),mix(.56,.8,stone));
}
vec3 kingdomFlake(vec3 N,vec3 V,vec3 L){
 float light=.18+.82*max(dot(N,L),0.);
 float spec=pow(max(dot(normalize(L+V),N),0.),27.);
 float edge=pow(1.-max(0.,dot(N,V)),3.);
 float textureNoise=noise(vOriginal*32.)*.65+noise(vOriginal*109.)*.35;
 vec3 c=vColour*(light*.84+.075)*(.66+.44*textureNoise)+vec3(.92,.78,.55)*spec*(vMat>54.5?.17:.88)+vColour*edge*.18;
 c+=meteorLight(vPos,N)*vColour*.75;
 return dreamFog(vPos,c,1.);
}

void main(){
 vec3 n=normalize(vNormal),V=normalize(uEye-vPos),L=normalize(uSun);
 if(!gl_FrontFacing)n=-n;
 if(vPart>=0.&&uHero>.5){
  vec3 shade=statueSurface(n,V,L,vPart,vColour);
  if(uKingdom>.5)shade=clamp(shade+meteorLight(vPos,n)*(.55+.45*shade),0.,1.);
  float dist=length(uEye-vPos);float haze=1.-exp(-pow(dist*.0062,1.7));
  gl_FragColor=vec4(uDream>.5?dreamFog(vPos,shade,1.):mix(shade,uFog,haze),1.);return;
 }
 if(uKingdom>.5&&vMat>56.5){gl_FragColor=vec4(clamp(vColour*1.32,0.,1.),1.);return;}
 if(uKingdom>.5&&vMat>50.5){gl_FragColor=vec4(vMat>52.5?kingdomFlake(n,V,L):kingdomRock(n,V,L),1.);return;}
 if(uDream>.5){gl_FragColor=vec4(dreamSurface(n,V,L),1.);return;}
 if(uNight>.5){gl_FragColor=vec4(nightSurface(n,V,L),1.);return;}
 if(uScribal>.5){gl_FragColor=vec4(scribalSurface(n,V,L),1.);return;}
 if(uThrone>.5){
  if(abs(vMat-8.)<.4){
   // Translucent animated fire: the separate additive pass permits traces of
   // other flame tongues and embers to shine through rather than opaque cones.
   float t=clamp(vPart,0.,1.);
   float turbulence=noise(vPos*vec3(29.,15.,29.)+vec3(uTime*.8,-uTime*4.6,uTime*.3));
   float rim=pow(max(abs(dot(n,V)),.08),.33);
   float alpha=(.17+.19*turbulence)*rim*(1.-smoothstep(.55,1.,t));
   alpha*=.66+.34*sin(uTime*7.+vPos.x*17.+vPos.y*12.)*.5+.16;
   vec3 col=mix(vec3(1.,.23,.015),vec3(1.,.88,.43),pow(1.-t,.61));
   if(vPart<0.){alpha=.83;col=vec3(1.,.34,.028);}
   gl_FragColor=vec4(col,clamp(alpha,0.,1.));return;
  }
  gl_FragColor=vec4(throneSurface(n,V,L),1.);return;
 }
 if(vMat>20.5){gl_FragColor=vec4(gateSurface(n,V,L),1.);return;}
 if(uProvisions>.5){gl_FragColor=vec4(provisionSurface(n,V,L),1.);return;}
 if(uBanquet>.5){gl_FragColor=vec4(banquetSurface(n,V,L),1.);return;}
 float m=vMat,metal=step(1.5,m)*(1.-step(5.5,m));
 float coarse=noise(vPos*2.7),fine=hash(floor(vPos*65.));
 float wear=noise(vPos*.65);
 vec3 base=vColour*(.71+.40*coarse+.11*fine);
 if(metal>.5)base=mix(base,base*.55,clamp((wear-.53)*1.2,0.,.24));
 if(m<.5||abs(m-1.)<.4||abs(m-10.)<.4){
  vec2 uv=abs(n.y)>.7?vPos.xz:vec2(abs(n.z)>.65?vPos.x:vPos.z,vPos.y);
  vec2 sz=m>9.?vec2(.95,.76):m>.5?vec2(.40,.21):vec2(.68,.34);
  vec2 b=uv/sz;b.x+=mod(floor(b.y),2.)*.5;
  vec2 f=fract(b);float edge=smoothstep(.018,.055,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  float tile=hash(vec3(floor(b),.1));base*=mix(.54,.85+.32*tile,edge);
  float bevel=(smoothstep(.04,.09,f.y)-smoothstep(.90,.97,f.y))*.20;
  base*=.88+bevel;
  if(m>.5&&m<1.5){base*=1.09;base+=vec3(.012,.028,.045)*edge;base+=vec3(.02,.055,.085)*tile;}
 }
 if(abs(m-12.)<.4||abs(m-13.)<.4){
  float stone=noise(vPos*4.2),chips=noise(vPos*18.),grit=noise(vPos*75.);
  float strata=noise(vPos*vec3(2.,27.,3.));
  base=vColour*(.66+.29*stone+.21*chips+.19*grit+.10*strata);
  if(m>12.5){base*=.75+.42*noise(vPos*.62)+.25*noise(vPos*15.);base+=vec3(.014,.011,.008)*noise(vPos*8.);}
  vec3 q=vPos*58.;float h=noise(q);vec3 g=vec3(noise(q+vec3(.18,0,0)),noise(q+vec3(0,.18,0)),noise(q+vec3(0,0,.18)))-h;
  n=normalize(n+(g-n*dot(n,g))*.55);
 }
 if(abs(m-7.)<.4){base*=.76+.29*sin(vPos.x*19.+vPos.z*12.+noise(vPos*4.)*7.);}
 if(abs(m-11.)<.4){base*=.89+.11*sin(vPos.x*47.)*sin(vPos.z*47.);}
 float diff=max(dot(n,L),0.),hemi=.20+.21*max(n.y,0.);float sh=shadow();
 vec3 H=normalize(L+V);
 float rough=metal>.5?30.:m>.5&&m<1.5?18.:8.;
 float spec=pow(max(dot(n,H),0.),rough)*(metal>.5?.86:.13);
 float rim=pow(1.-max(dot(n,V),0.),3.);
 vec3 cool=mix(vec3(.25,.34,.48),vec3(.18,.29,.52),uNight);
 vec3 reflected=base*(hemi+diff*1.25*sh)*uLight + base*cool*(.40+.30*rim);
 reflected+=uLight*spec*sh*(metal>.5?mix(.5,1.,coarse):.65);
 if(metal>.5){float band=.3+.7*pow(max(0.,dot(reflect(-V,n),normalize(vec3(-.3,.8,.6)))),10.);reflected+=base*band*.26;}
 if(vPart>=0.&&abs(vPart-uSelected)<.1){reflected+=vec3(.10,.06,.015)*(.35+.6*rim);reflected*=1.10;}
 if(abs(m-8.)<.4){reflected=base*1.6+vec3(.16,.08,.04)*(sin(uTime*8.+vPos.x)*.08+.12);}
 float dist=length(uEye-vPos);float fog=1.-exp(-pow(dist*.0125,1.6));
 if(m>7.5&&m<8.5)fog*=.32;
 reflected=mix(reflected,uFog,fog);
 reflected=pow(max(vec3(0.),reflected),vec3(.96));
 gl_FragColor=vec4(clamp(reflected,0.,1.),1.);
}
`;
const SHADOW_VS=`attribute vec3 aPosition;uniform mat4 uLightVP;void main(){gl_Position=uLightVP*vec4(aPosition,1.);}`;
const SHADOW_FS=`precision mediump float;void main(){float d=gl_FragCoord.z;vec2 enc=fract(vec2(1.,255.)*d);enc.x-=enc.y/255.;gl_FragColor=vec4(enc,0.,1.);}`;
function program(gl,vs,fs){
 const mk=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(log)}return sh};
 const p=gl.createProgram(),v=mk(gl.VERTEX_SHADER,vs),f=mk(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
function svgIcon(name){
 const shapes={left:'<path d="M14 5l-7 7 7 7M7 12h13"/>',right:'<path d="M10 5l7 7-7 7M4 12h13"/>',reset:'<path d="M4 10a8 8 0 1 1 1.9 7.5M4 4v6h6"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',sound:'<path d="M4 9v6h4l5 4V5L8 9H4zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',expand:'<path d="M5 9V5h4m6 0h4v4m0 6v4h-4m-6 0H5v-4"/>'};
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>'
}
export function mountWorld(host,index,mode='journey'){
 if(!host)return null;
 const canvas=document.createElement('canvas');canvas.className='world-canvas';canvas.setAttribute('aria-hidden','true');
 const sky=document.createElement('div');sky.className='world-sky';
 const wrap=document.createElement('div');wrap.className='world-layer';wrap.append(sky,canvas);
 const dust=document.createElement('div');dust.className='world-dust';dust.setAttribute('aria-hidden','true');dust.innerHTML=Array.from({length:18},(_,i)=>'<i style="--x:'+(8+rnd(i+70)*90)+'%;--y:'+(8+rnd(i+17)*80)+'%;--s:'+(1+rnd(i+91)*2)+'px;--delay:-'+(rnd(i+30)*16)+'s;--speed:'+(13+rnd(i+20)*14)+'s"></i>').join('');wrap.append(dust);
 const modelStatus=document.createElement('div');modelStatus.className='world-model-status';modelStatus.setAttribute('role','status');
 const filmPlate=document.createElement('div');filmPlate.className='kingdom-film-plate';filmPlate.setAttribute('aria-hidden','true');
 const filmVeil=document.createElement('div');filmVeil.className='kingdom-film-veil';filmVeil.setAttribute('aria-hidden','true');
 const filmLens=document.createElement('div');filmLens.className='kingdom-film-lens';filmLens.setAttribute('aria-hidden','true');
 wrap.append(filmPlate,filmVeil,filmLens);
 const controls=document.createElement('div');controls.className='world-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','3D scene instructions');
 controls.innerHTML='<div class="world-mode-group"><span class="world-guide"><i></i><span>Drag to explore</span></span></div>';
 let gl,p,sp,buffer,motionBuffer,shadowTex,shadowFbo,shadowDepth,shadowVP,envTex,rockTex,filmPost=null;
 try{
  gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  if(!gl)return null;
  p=program(gl,VS,FS);sp=program(gl,SHADOW_VS,SHADOW_FS);
  buffer=gl.createBuffer();motionBuffer=gl.createBuffer();shadowTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  shadowFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowTex,0);
  shadowDepth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,shadowDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,1024,1024);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,shadowDepth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow framebuffer unavailable');gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  envTex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,envTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([90,100,113,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);
 }catch(err){console.warn('3D preview unavailable:',err.message);return null}
 const rockTextureUnit=2;
 gl.activeTexture(gl.TEXTURE2);rockTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,rockTex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
 const U=Object.fromEntries(['uVP','uLightVP','uEye','uSun','uLight','uFog','uTime','uSelected','uShadowEnabled','uNight','uShadow','uHero','uEnv','uEnvReady','uRockTex','uRockReady','uBanquet','uProvisions','uScribal','uThrone','uDream','uKingdom','uSequence','uDawn','uGrowth','uStoneCentre','uMeteorDir'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const attr=[['aPosition',3,0],['aNormal',3,3],['aColour',3,6],['aMat',1,9],['aPart',1,10]].map(([n,size,off])=>[gl.getAttribLocation(p,n),size,off]);
 const motionAttr=gl.getAttribLocation(p,'aMotion');
 const shadowAttr=gl.getAttribLocation(sp,'aPosition'),shadowU=gl.getUniformLocation(sp,'uLightVP');
 let scene,count=0,shadowCount=0,opaqueCount=0,heroActive=false,sceneGeneration=0,angle=0,elevation=0,zoom=1,targetAngle=0,targetElevation=0,targetZoom=1,selected=-1,frame=0,disposed=false,visible=true,redMotion=matchMedia('(prefers-reduced-motion: reduce)').matches,launch=0,enter=0,transition=0,focusY=null,focusZoom=1,focusAim=null,focusDistance=1;
 let cameraPos,cameraTarget,previous=0,pointer=null,dirty=true,lastFrame=0,filmScale=1,frameMean=33;
 let seqTime=LENGTH,seqPlaying=false,seqWall=0,seqReady=false,seqLastPhase=-1,seqLastUI=-1,kingRanges=null,kingShadowMode='',filmMode=false,autoPending=false,filmReadyAt=0,lastGradeTime=-1,lastGradePlaying=null;
 const seqConsole=document.createElement('div');seqConsole.className='kingdom-console';seqConsole.hidden=true;
 seqConsole.innerHTML='<div class="kingdom-film-header"><span>Study 08</span><strong>The Kingdom That Shall Stand</strong><button type="button" class="kingdom-sound" aria-label="Enable cinematic sound" aria-pressed="false">'+svgIcon('sound')+'<span>Sound off</span></button></div><div class="kingdom-phases" role="group" aria-label="Dream sequence chapters">'+PHASES.map((title,i)=>'<button type="button" data-kingdom-phase="'+i+'" aria-pressed="false">'+title+'</button>').join('')+'</div><div class="kingdom-transport"><button type="button" class="kingdom-play" aria-label="Play sequence"><span aria-hidden="true">▶</span><span class="kingdom-play-word">Play</span></button><input class="kingdom-scrub" type="range" aria-label="Dream sequence progress" min="0" max="'+LENGTH+'" step="0.05" value="0"><output class="kingdom-clock" aria-hidden="true">0:00 / 0:'+LENGTH+'</output><button type="button" class="kingdom-skip">Skip animation</button><a class="kingdom-open" href="#study-8">Open study</a></div>';
 const seqQuick=document.createElement('button');seqQuick.type='button';seqQuick.className='world-sequence-button';seqQuick.hidden=true;seqQuick.innerHTML='<span aria-hidden="true">▶</span> Play sequence';controls.querySelector('.world-mode-group').append(seqQuick);
 const playButton=seqConsole.querySelector('.kingdom-play'),scrub=seqConsole.querySelector('.kingdom-scrub'),clock=seqConsole.querySelector('.kingdom-clock');
 const filmSound=seqConsole.querySelector('.kingdom-sound');let filmAudio=null;
 const timeLabel=t=>'0:'+String(Math.min(LENGTH,Math.floor(t))).padStart(2,'0');
 function updateSequenceUI(force=false){
  if(index!==7)return;
  let phase=phaseAt(seqTime);
  if(force||phase!==seqLastPhase){
   seqLastPhase=phase;host.dataset.sequencePhase=String(phase);
   seqConsole.querySelectorAll('[data-kingdom-phase]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.kingdomPhase)===phase)));
  }
  if(force||Math.abs(seqTime-seqLastUI)>.085){seqLastUI=seqTime;scrub.value=seqTime;clock.value=timeLabel(seqTime)+' / 0:'+LENGTH;host.dataset.sequenceTime=seqTime.toFixed(2)}
  const end=seqTime>=LENGTH-.01,word=seqPlaying?'Pause':end?'Replay':redMotion?'Next':'Play';
  if(playButton.querySelector('.kingdom-play-word').textContent!==word){playButton.querySelector('.kingdom-play-word').textContent=word;playButton.querySelector('[aria-hidden]').textContent=seqPlaying?'Ⅱ':end?'↻':redMotion?'→':'▶';playButton.setAttribute('aria-label',word==='Next'?'Next dream chapter':word+' sequence');}
  playButton.disabled=!seqReady;scrub.disabled=!seqReady;
  seqConsole.querySelectorAll('[data-kingdom-phase]').forEach(b=>b.disabled=!seqReady);
  seqQuick.disabled=!seqReady;const quickLabel=seqReady?(redMotion?'Explore sequence':'Replay sequence'):'Preparing sequence…';
  if(seqQuick.dataset.label!==quickLabel){seqQuick.dataset.label=quickLabel;seqQuick.innerHTML='<span aria-hidden="true">↻</span> '+quickLabel;}
  host.dataset.sequencePlaying=String(seqPlaying);
  host.classList.toggle('kingdom-playing',seqPlaying);
  seqQuick.hidden=filmMode||host.classList.contains('world-illustrated');
  seqConsole.hidden=!filmMode||host.classList.contains('world-illustrated');
 }
 function film(on){
  filmMode=on;if(!on)closeFilmAudio();
  host.classList.toggle('kingdom-cinema',on);
  host.classList.toggle('world-expanded',on);
  const current=host.querySelector('.journey-scene.active');
  if(current){const content=current.querySelector('.journey-inner');if(content)content.inert=on;}
  dirty=true;
 }
 function stopSequence(){autoPending=false;seqPlaying=false;seqWall=0;updateSequenceUI(true);updateFilmAudio(false)}
 function seekSequence(t){if(index!==7||!seqReady)return;stopSequence();seqTime=clamp(t,0,LENGTH);dirty=true;updateSequenceUI(true)}
 function finishSequence(){
  if(index!==7)return;
  const focused=seqConsole.contains(document.activeElement);
  autoPending=false;seqPlaying=false;seqWall=0;seqTime=LENGTH;film(false);
  targetAngle=targetElevation=angle=elevation=0;targetZoom=zoom=1;
  updateSequenceUI(true);updateFilmGrade();if(focused&&!seqQuick.disabled)seqQuick.focus({preventScroll:true});dirty=true;
 }
 function keepSequenceInView(){
  // No forced scroll during autoplay; controls remain reachable even when the visitor scrolls.
  if(mode==='journey'&&filmMode&&window.scrollY>0){const b=host.getBoundingClientRect();if(b.top<-3&&b.height<=innerHeight+2)window.scrollTo({top:0,behavior:'instant'});}
 }
 function toggleSequence(){
  if(index!==7||!seqReady)return;
  if(seqPlaying){stopSequence();keepSequenceInView();return}
  if(seqTime>=LENGTH-.01){seqTime=0;targetAngle=targetElevation=0;targetZoom=1;angle=elevation=0;zoom=1;if(redMotion){seekSequence(0);return}}
  if(redMotion){const phase=phaseAt(seqTime);seekSequence(phase===3?0:CHAPTERS[phase+1]);return}
  autoPending=false;seqPlaying=true;seqWall=0;dirty=true;updateSequenceUI(true);
 }
 function showSequence(){
  if(index!==7||!seqReady)return;film(true);seekSequence(0);
  targetAngle=targetElevation=angle=elevation=0;targetZoom=zoom=1;
  if(!redMotion)toggleSequence();else updateSequenceUI(true);
 }
 function readySequence(){
  if(index!==7)return;
  seqReady=true;
  if(autoPending&&!redMotion){seqTime=0;film(true);filmReadyAt=performance.now();seqWall=0;}
  else if(!filmMode){seqTime=LENGTH;autoPending=false;}
  updateSequenceUI(true);dirty=true;
 }
 function closeFilmAudio(){
  const a=filmAudio;filmAudio=null;
  if(a){try{a.noise.stop();a.bass.stop()}catch{}a.context.close().catch(()=>{})}
  filmSound.setAttribute('aria-pressed','false');filmSound.setAttribute('aria-label','Enable cinematic sound');filmSound.querySelector('span').textContent='Sound off';
 }
 async function toggleFilmAudio(){
  if(filmAudio){closeFilmAudio();return}
  try{
   const context=new AudioContext(),noise=context.createBufferSource(),buff=context.createBuffer(1,context.sampleRate*6,context.sampleRate),samples=buff.getChannelData(0);
   let k=0,m=0;for(let i=0;i<samples.length;i++){k=(k+.052*(Math.random()*2-1))/1.052;m=(m+.16*k)/1.16;samples[i]=m*3.1;}
   noise.buffer=buff;noise.loop=true;const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=400;
   const wind=context.createGain();wind.gain.value=0;noise.connect(filter).connect(wind).connect(context.destination);
   const crackFilter=context.createBiquadFilter();crackFilter.type='bandpass';crackFilter.frequency.value=1350;crackFilter.Q.value=.7;
   const crack=context.createGain();crack.gain.value=0;noise.connect(crackFilter).connect(crack).connect(context.destination);
   const bass=context.createOscillator();bass.type='sine';bass.frequency.value=42;const low=context.createGain();low.gain.value=0;bass.connect(low).connect(context.destination);
   filmAudio={context,noise,bass,filter,wind,low,crack,crackFilter};noise.start();bass.start();filmSound.setAttribute('aria-pressed','true');filmSound.setAttribute('aria-label','Disable cinematic sound');filmSound.querySelector('span').textContent='Sound on';
   await context.resume();updateFilmAudio(seqPlaying);
  }catch{closeFilmAudio()}
 }
 function updateFilmAudio(active){
  const a=filmAudio;if(!a)return;const now=a.context.currentTime,age=seqTime-IMPACT;
  const blast=age>=0?Math.exp(-age*2.9):0;
  const gale=age>=0&&seqTime<GROWTH_START?Math.sin(Math.min(1,age/(GROWTH_START-IMPACT))*Math.PI):0;
  const swell=seqTime>=GROWTH_START?Math.sin(Math.min(1,(seqTime-GROWTH_START)/(LENGTH-GROWTH_START))*Math.PI):0;
  const travel=seqTime>=STONE_START&&seqTime<IMPACT?Math.pow((seqTime-STONE_START)/(IMPACT-STONE_START),1.6):0;
  a.filter.frequency.setTargetAtTime(240+780*gale+1200*blast+1550*travel,now,.10);
  a.wind.gain.setTargetAtTime(active?.022+.045*gale+.092*blast+.028*swell+.065*travel:0,now,.085);
  a.bass.frequency.setTargetAtTime(29+22*travel+8*swell,now,.09);
  a.low.gain.setTargetAtTime(active?.010+.062*blast+.021*swell+.024*travel:0,now,.065);
  const crack=age>=0.?Math.exp(-age*4.6):0;
  a.crackFilter.frequency.setTargetAtTime(900+1400*travel+900*crack,now,.075);
  a.crack.gain.setTargetAtTime(active?.013*travel+.068*crack+.009*gale:0,now,.055);
 }
 function updateFilmGrade(){
  if(lastGradeTime===seqTime&&lastGradePlaying===seqPlaying)return;lastGradeTime=seqTime;lastGradePlaying=seqPlaying;
  const g=cinemaGrade(seqTime);
  filmLens.style.setProperty('--daylight',String(g.skyBreak));
  filmPlate.style.opacity=String(g.matte);
  filmPlate.style.transform='scale('+(1.25-g.drift*.25)+') translate('+((1-g.drift)*-2.8)+'%,'+((1-g.drift)*-1.8)+'%)';
  filmVeil.style.opacity=String(g.veil);
  filmVeil.style.transform='scale('+(1.05+g.veil*.10)+') translateX('+((1-g.veil)*2)+'%)';
  filmLens.style.setProperty('--impact',String(g.impact));filmLens.style.setProperty('--intro',String(seqPlaying?g.intro:0));
  // The still end plate is the destination, not a live render wasting GPU cycles.
  host.dataset.filmShot=String(cinemaCamera(seqTime,host.clientWidth<640).shot);
 }

 let coords=[],audio=null,envReady=false,envRequested=false,contextLost=false,hasAnimatedMaterials=false,rockReady=false,rockRequested=false;
 function prepareRock(){
  if(rockRequested)return;rockRequested=true;const img=new Image();
  img.onload=()=>{if(disposed||contextLost)return;gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,rockTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);rockReady=true;dirty=true;host.dataset.rockMaterial='ready';};
  img.onerror=()=>{rockRequested=false;};img.src='/daniel/assets/kingdom-rock-texture.jpg';
 }
 function prepareEnvironment(){
  if(envRequested)return;envRequested=true;const skyImage=new Image();
  skyImage.onload=()=>{if(disposed||contextLost)return;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,envTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,skyImage);gl.activeTexture(gl.TEXTURE0);envReady=true;dirty=true;host.dataset.environment='sky';};
  skyImage.onerror=()=>{envRequested=false;};skyImage.src='/daniel/assets/sky-dusk.jpg';
 }
 function silence(){
  const current=audio;audio=null;
  if(current){try{current.source.stop()}catch{}current.context.close().catch(()=>{})}
  const button=controls.querySelector('[data-camera=sound]');if(button){button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Enable ambient sound')}
 }
 async function toggleSound(button){
  if(audio){silence();return}
  let current=null;
  try{
   const context=new AudioContext();const buffer=context.createBuffer(1,context.sampleRate*5,context.sampleRate);const data=buffer.getChannelData(0);let last=0;
   for(let i=0;i<data.length;i++){last=(last+.021*(Math.random()*2-1))/1.021;data[i]=last*3.0}
   const source=context.createBufferSource();source.buffer=buffer;source.loop=true;
   const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=220;
   const gain=context.createGain();gain.gain.value=.032;source.connect(filter).connect(gain).connect(context.destination);
   current=audio={source,context};source.start();button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Disable ambient sound');
   await context.resume();if(disposed||audio!==current){try{source.stop()}catch{}if(context.state!=='closed')context.close().catch(()=>{})}
  }catch{if(audio===current)silence()}
 }
 const off=(el,type,fn,opts)=>{el.addEventListener(type,fn,opts);return ()=>el.removeEventListener(type,fn,opts)};
 const handlers=[];
 function shadow(){
  const centre=index===7?(seqTime<IMPACT?[0,5,0]:[0,10,-4]):index===6?[0,5,0]:index===0?[0,5,-3]:index===5?[0,4,-5]:[0,2,-2],radius=index===7?(seqTime<IMPACT?12:55):index===6?10:index===1?10.2:index===2?8.9:index===3?13.5:index===4?12.7:index===5?16:index===7?42:index===0?35:22;
  shadowVP=matMul(ortho(-radius,radius,-radius,radius,.1,index===7?170:100),view(add(centre,mul(norm(index===7?mix(scene.sun,[-.75,.63,.46],dawn(seqTime)):scene.sun),index===7?70:45)),centre));
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);gl.viewport(0,0,1024,1024);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.useProgram(sp);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(shadowAttr);gl.vertexAttribPointer(shadowAttr,3,gl.FLOAT,false,44,0);gl.uniformMatrix4fv(shadowU,false,shadowVP);
  gl.drawArrays(gl.TRIANGLES,0,shadowCount);
  if(index===7&&kingRanges){
   if(seqTime<IMPACT&&heroActive&&kingRanges.hero.count)gl.drawArrays(gl.TRIANGLES,kingRanges.hero.start,kingRanges.hero.count);
   if(mountainGrowth(seqTime)>.995)gl.drawArrays(gl.TRIANGLES,kingRanges.mountain.start,kingRanges.mountain.count);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 function uploadScene(hero=false){
  const mesh=new Mesh();let geometry;
  kingRanges=null;heroActive=hero;
  if(index===7){
   const range=(fn)=>{const start=mesh.v.length/11;fn();return {start,count:mesh.v.length/11-start}};
   const terrain=range(()=>buildDreamLandscape(mesh));
   const stone=range(()=>buildKingdomStone(mesh));
   const mountain=range(()=>buildKingdomMountain(mesh));
   let chaffData;const chaff=range(()=>{chaffData=buildKingdomChaff(mesh)});
   let sparkData;const sparks=range(()=>{sparkData=buildMeteorSparks(mesh)});
   let coreData;const cores=range(()=>{if(hero){kingFracture=kingFracture||fractureMotion(statueHeroData);coreData=buildFractureCores(mesh,statueHeroData,kingFracture)}});
   const solidFloats=mesh.v.length,dome=new Mesh();
   dome.ellipsoid(0,0,0,132,105,132,[1,1,1],50,-1,0,64,32);
   const heroCount=hero?statueHeroData.length/11:0;
   const sculpt={start:solidFloats/11,count:heroCount};
   const skyRange={start:sculpt.start+heroCount,count:dome.v.length/11};
   count=skyRange.start+skyRange.count;opaqueCount=skyRange.start;shadowCount=terrain.count;
   kingRanges={terrain,stone,mountain,chaff,cores,sparks,hero:sculpt,sky:skyRange};
   geometry=new Float32Array(count*11);geometry.set(mesh.v);if(hero)geometry.set(statueHeroData,solidFloats);geometry.set(dome.v,skyRange.start*11);
   const motion=new Float32Array(count*4);motion.set(chaffData,chaff.start*4);motion.set(sparkData,sparks.start*4);if(coreData)motion.set(coreData,cores.start*4);
   if(hero){kingFracture=kingFracture||fractureMotion(statueHeroData);motion.set(kingFracture,sculpt.start*4)}
   gl.bindBuffer(gl.ARRAY_BUFFER,motionBuffer);gl.bufferData(gl.ARRAY_BUFFER,motion,gl.STATIC_DRAW);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
   kingShadowMode=seqTime<IMPACT?'image':seqTime>=GROWTH_END?'mountain':'terrain';shadow();dirty=true;hasAnimatedMaterials=false;return;
  }
  if(index===0&&gateGeometry){geometry=gateGeometry;}
  else{
   scene.build(mesh);
   const dome=new Mesh();if(index===6)buildDreamSky(dome);
   const solids=mesh.v.length+(hero?statueHeroData.length:0);
   geometry=new Float32Array(solids+dome.v.length);geometry.set(mesh.v);if(hero)geometry.set(statueHeroData,mesh.v.length);
   geometry.set(dome.v,solids);if(index===6)mesh.dreamSolidCount=solids/11;
   if(index===0)gateGeometry=geometry;
  }
  // For this room alone, flames render additively over the opaque geometry.
  // Keep individual fire triangles out of the shadow map.
  count=geometry.length/11;opaqueCount=mesh.dreamSolidCount||count;
  if(index===5){
   let fireFloats=0;for(let k=0;k<geometry.length;k+=33)if(Math.abs(geometry[k+9]-8)<.4)fireFloats+=33;
   const sorted=new Float32Array(geometry.length);let a=0,b=geometry.length-fireFloats;
   opaqueCount=b/11;
   for(let k=0;k<geometry.length;k+=33){
    const fire=Math.abs(geometry[k+9]-8)<.4;const offset=fire?b:a;
    for(let j=0;j<33;j++)sorted[offset+j]=geometry[k+j];
    if(fire)b+=33;else a+=33;
   }
   geometry=sorted;
  }
  shadowCount=index===5||index===6?opaqueCount:mesh.banquetShadowCount||count;heroActive=hero;hasAnimatedMaterials=false;
  if(index!==6){for(let k=9;k<geometry.length;k+=11){if(Math.abs(geometry[k]-8)<.4){hasAnimatedMaterials=true;break}}}
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);shadow();dirty=true;
 }
 function loadScene(i,anim=true){
  if(contextLost)return;
  if(host.dataset.hero==='fallback')setFallback(false);
  const previousIndex=index;
  stopSequence();if(previousIndex===7){film(false);host.classList.remove('kingdom-playing');}
  seqReady=false;seqTime=i===7&&!redMotion?0:LENGTH;seqLastPhase=-1;seqLastUI=-1;lastGradeTime=-1;lastGradePlaying=null;
  index=i;scene=mode==='statue'?isolated:SCENES[i];const generation=++sceneGeneration;delete host.dataset.firstFrame;
  const useHero=(index===6||index===7)&&!!statueHeroData;
  if(index===7){prepareRock();autoPending=!redMotion;film(autoPending);updateFilmGrade();}else{filmPlate.style.opacity='0';filmVeil.style.opacity='0';delete host.dataset.filmShot;}
  delete host.dataset.heroRevision;
  if(index===6||index===7){
   prepareEnvironment();
   host.dataset.hero=useHero?'ready':'loading';
   modelStatus.textContent=useHero?'':index===7?'Preparing the dream sequence…':'Loading 3D statue…';
  }else{
   delete host.dataset.hero;modelStatus.textContent='';if(index===0)prepareEnvironment();
   // Fetch while approaching Study 7, so its exhibit can often open immediately.
   if(index===5||index===7)requestStatueHero().catch(()=>{});
  }
  // Before the final mesh is ready, draw only the dream landscape.
  // Never upload or display an earlier sculpt.
  if(index!==7||useHero)uploadScene(useHero);
  if((index===6||index===7)&&!useHero){
   requestStatueHero().then(()=>{
    if(disposed||contextLost||generation!==sceneGeneration||(index!==6&&index!==7))return;
    uploadScene(true);
    host.dataset.hero='ready';host.dataset.heroRevision='7';modelStatus.textContent='';if(index===7)readySequence()
   }).catch(err=>{
    if(disposed||contextLost||generation!==sceneGeneration||(index!==6&&index!==7))return;
    host.dataset.hero='fallback';modelStatus.textContent='';
    // A failed download leaves a deliberate illustrated view, not the retired prototype.
    setFallback(true);
    console.warn('Detailed statue unavailable; using illustrated view:',err.message);
   });
  }else if(useHero){host.dataset.heroRevision='7';if(index===7)readySequence();}
  seqQuick.hidden=index!==7||filmMode;seqConsole.hidden=index!==7||!filmMode;
  if(index===7)updateSequenceUI(true);else{delete host.dataset.sequencePhase;delete host.dataset.sequenceTime;delete host.dataset.sequencePlaying;}
  angle=targetAngle=0;elevation=targetElevation=0;zoom=targetZoom=1;focusY=focusAim=null;focusZoom=focusDistance=1;
  cameraPos=scene.cam;cameraTarget=scene.target;
  selected=mode==='statue'?0:-1;launch=anim&&!redMotion?performance.now():0;
  sky.dataset.scene=String(index);wrap.classList.toggle('dream-world',index===6||index===7);wrap.classList.toggle('kingdom-world',index===7);host.classList.toggle('kingdom-active',index===7);
  const atmospheric=[0,6,7].includes(index)&&mode!=='statue';
  if(index===6||index===7){sky.style.background='linear-gradient(180deg,#061323d9,#1524378f 57%,#161c31c2),url(/daniel/assets/sky-dusk.jpg) center 54% / cover';}
  else if(atmospheric){sky.style.background='linear-gradient(180deg,#07122120,#8c755d36),url(/daniel/assets/sky-dusk.jpg) center 65% / cover';}
  else if(index===2){sky.style.background='linear-gradient(180deg,#d7af7960,#a47f5460),url(/daniel/assets/sky-dusk.jpg) center 62% / cover';}
  else if(index===4){sky.style.background='linear-gradient(180deg,#041027ac,#0d243a9c),url(/daniel/assets/sky-dusk.jpg) center 45% / cover';}
  else if(index===5){sky.style.background='radial-gradient(ellipse at 84% 23%,#fff1ba 0%,#e9b879 21%,#9c8b7a 53%,#485d71 91%)';}
  else sky.style.background='radial-gradient(ellipse at 70% 45%,'+scene.sky[2]+'55,transparent 55%),linear-gradient(180deg,'+scene.sky[0]+' 0%,'+scene.sky[1]+' 72%,'+scene.sky[2]+' 100%)';
  dirty=true;wrap.classList.add('world-reveal');setTimeout(()=>wrap.classList.remove('world-reveal'),720);
 }

 function resize(){
  const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;
  const dpr=Math.min(devicePixelRatio||1,index===7&&seqPlaying?1.20*filmScale:mode==='statue'?1.5:1.35,Math.sqrt((index===7&&seqPlaying?1100000*filmScale*filmScale:1520000)/(width*height)));
  const w=Math.floor(width*dpr),h=Math.floor(height*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}
 }
 function draw(time){
  if(disposed)return;frame=requestAnimationFrame(draw);
  if(contextLost||!visible||document.hidden||host.classList.contains('world-illustrated')||(index===7&&!seqReady)){seqWall=0;updateFilmAudio(false);return;}
  // Avoid burning battery when a settled scene is not being manipulated.
  if(time-lastFrame<33)return;
  if(index===7&&seqPlaying&&lastFrame){frameMean=frameMean*.95+Math.min(130,time-lastFrame)*.05;if(frameMean>58&&filmScale>.72){filmScale=Math.max(.72,filmScale-.10);frameMean=41;}}
  lastFrame=time;resize();
  const dt=Math.min(.05,(time-previous)/1000||.03);previous=time;
  if(index===7&&autoPending&&seqReady&&!redMotion&&(rockReady||time-filmReadyAt>1100)){autoPending=false;seqPlaying=true;seqWall=0;updateSequenceUI(true);dirty=true;}
  if(index===7&&seqPlaying&&seqReady){
   // Brief slow motion allows the impact to read before the wider cut.
   const slow=seqTime>IMPACT-.56&&seqTime<IMPACT+.78?.46:1;
   const advance=seqWall?Math.min(.19,(time-seqWall)/1000)*slow:0;seqWall=time;
   seqTime=Math.min(LENGTH,seqTime+advance);dirty=true;
   if(seqTime>=LENGTH){finishSequence()}else updateSequenceUI();
  }
  if(index===7){
   updateFilmGrade();updateFilmAudio(seqPlaying);
   if(seqTime>=GROWTH_START+6.0){
    if(host.dataset.firstFrame!=='ready'){host.dataset.firstFrame='ready';host.dispatchEvent(new Event('daniel-world-frame'));}
    return;
   }
  }
  if(index===7&&kingRanges){
   const next=seqTime<IMPACT?'image':seqTime>=GROWTH_END?'mountain':'terrain';
   if(next!==kingShadowMode){kingShadowMode=next;shadow();dirty=true}
  }
  const settling=Math.abs(angle-targetAngle)+Math.abs(elevation-targetElevation)+Math.abs(zoom-targetZoom)>.0005;
  const focusMoving=mode==='statue'&&(focusAim!==null?(focusY===null||Math.abs(focusAim-focusY)>.001||Math.abs(focusZoom-focusDistance)>.001):focusY!==null);
  if((redMotion||!hasAnimatedMaterials)&&!dirty&&!settling&&!focusMoving&&!enter&&(!launch||time-launch>1300))return;
  const smooth=redMotion?1:Math.min(1,dt*7);
  angle+=(targetAngle-angle)*smooth;elevation+=(targetElevation-elevation)*smooth;zoom+=(targetZoom-zoom)*smooth;
  let target=scene.target.slice(),pos=scene.cam.slice();
  if(mode==='statue'){if(focusAim!==null){focusY=focusY??scene.target[1];focusY+=(focusAim-focusY)*smooth;focusZoom+=(focusDistance-focusZoom)*smooth}else if(focusY!==null){focusY+=(scene.target[1]-focusY)*smooth;focusZoom+=(1-focusZoom)*smooth;if(Math.abs(focusY-scene.target[1])<.01&&Math.abs(focusZoom-1)<.01)focusY=null}}
  const mobile=host.clientWidth<640,aspect=canvas.width/Math.max(canvas.height,1);
  if(mode==='statue'&&focusY!==null){
   target[1]=focusY;
   const dir=norm([scene.cam[0]-scene.target[0],.09,scene.cam[2]-scene.target[2]]);
   const focused=add(target,mul(dir,15.15/focusZoom));focused[1]+=.17;
   const blend=clamp((focusZoom-1)*1.6,0,1);pos=mix([scene.cam[0],scene.cam[1]+focusY-scene.target[1],scene.cam[2]],focused,blend);
  }
  let shotFov=null;
  if(index===7){
   const shot=cinemaCamera(seqTime,mobile);pos=shot.pos;target=shot.target;shotFov=shot.fov;
  }
  if(index!==7&&mode!=='statue'&&mode!=='kingdom'&&mobile){
   const expanded=host.classList.contains('world-expanded');
   target[1]+=index===0?(expanded?.0:.65):index===1?(expanded?.10:.18):index===2?(expanded?.04:.13):index===3?(expanded?.0:.05):index===4?(expanded?.12:.48):index===5?(expanded?.08:.32):index===6?(expanded?.0:-.10):1.4;pos[1]+=index===0?.75:index===1?.68:index===2?.48:index===3?.48:index===4?.40:index===5?.30:index===6?.05:1.1;pos[2]+=index===0?4.0:index===1?(expanded?1.55:1.0):index===2?(expanded?1.72:2.42):index===3?(expanded?1.25:2.07):index===4?(expanded?1.15:2.20):index===5?(expanded?1.0:1.90):index===6?(expanded?1.2:5.0):1;
  }
  const delta=sub(pos,target),radius=Math.hypot(delta[0],delta[2])*zoom,theta=Math.atan2(delta[0],delta[2])+angle;
  if([0,4,6,7].includes(index)&&mode!=='statue')sky.style.backgroundPosition='center, '+(50+angle*8)+'% '+(index===4?45:65)+'%';
  const t=launch?clamp((time-launch)/1300,0,1):1;
  const fly=index===7?1:1+(1-ease(t))*.23;
  let E=[target[0]+Math.sin(theta)*radius*fly,target[1]+delta[1]*zoom+elevation*Math.max(radius,6),target[2]+Math.cos(theta)*radius*fly];
  if(index===0){E[0]=clamp(E[0],-8.45,8.45);E[1]=clamp(E[1],1.6,13.8);}
  if(index===2){E[0]=clamp(E[0],-5.74,5.74);E[1]=clamp(E[1],1.9,5.28);E[2]=Math.min(10.5,E[2]);}
  if(index===3){E[0]=clamp(E[0],-5.72,5.72);E[1]=clamp(E[1],1.95,5.72);E[2]=Math.min(11.55,E[2]);}
  if(index===4){
   // Avoid moving through the canopy supports while zooming into the lamp.
   const near=1-ease(clamp((zoom-.59)/.39,0,1));
   E[0]=clamp(E[0],-5.65+3.62*near,6.36);
   E[1]=clamp(E[1],2.30,6.6);E[2]=clamp(E[2],4.02,8.25);
  }
  if(index===5){
   E[0]=clamp(E[0],-5.23,5.23);
   E[1]=clamp(E[1],1.80,6.05);
   E[2]=clamp(E[2],-3.25,11.5);
  }
  if(index===6)E[1]=clamp(E[1],1.08,16.0);
  if(index===7){E[1]=clamp(E[1],1.03,90.0);const r=Math.hypot(E[0],E[2]);if(r>109){E[0]*=109/r;E[2]*=109/r;}}
  if(enter){const v=ease(clamp((time-enter)/1450,0,1));E=mix(E,[0,2.9,-1.0],v);target=mix(target,[0,3.6,-12],v)}
  let shift=mode==='statue'||mode==='kingdom'||host.classList.contains('world-expanded')?0:mobile?.07:index===1?.29:index===2?.43:index===3?.27:index===4?.31:index===5?.31:index===6?.35:.37,shiftY=mode==='statue'?.065:mobile?(index===0?(host.classList.contains('world-expanded')?-.025:.36):index===1?(host.classList.contains('world-expanded')?.03:.41):index===2?(host.classList.contains('world-expanded')?.025:.46):index===3?(host.classList.contains('world-expanded')?.02:.46):index===4?(host.classList.contains('world-expanded')?.035:.30):index===5?(host.classList.contains('world-expanded')?.02:.43):index===6?(host.classList.contains('world-expanded')?.03:.58):.25):index===6?.105:.015;
  if(index===7){shift=0;shiftY=mobile?.06:.015;}
  const VP=matMul(perspective((index===7?(shotFov??(mobile?59:48)):mode==='statue'?48:mobile?(index===0?66:index===2?63:index===3?67:index===4?(host.classList.contains('world-expanded')?73:80):index===5?(host.classList.contains('world-expanded')?63:71):index===6?(host.classList.contains('world-expanded')?56:63):59):index===3?52:index===4?(host.classList.contains('world-expanded')?62:58):index===5?(host.classList.contains('world-expanded')?51:50):index===6?46:48)*PI/180+(index===4?Math.max(0,zoom-1)*.35:0),aspect,.18,index===7?270:155,shift,shiftY),view(E,target));
  if(index===7&&!filmPost){filmPost=createKingdomPost(gl,program);}
  const optical=index===7&&filmPost?.begin(canvas.width,canvas.height);
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(p);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);attr.forEach(([a,size,off])=>{if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,44,off*4)}});
  gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniformMatrix4fv(U.uLightVP,false,shadowVP);gl.uniform3fv(U.uEye,E);const day=index===7?dawn(seqTime):0;
  gl.uniform3fv(U.uSun,norm(index===7?mix(scene.sun,[-.84,.48,-.28],day):scene.sun));gl.uniform3fv(U.uLight,scene.light);gl.uniform3fv(U.uFog,index===7?mix(scene.fog,[.60,.57,.49],day):scene.fog);gl.uniform1f(U.uTime,redMotion?0:time/1000);gl.uniform1f(U.uSelected,selected);gl.uniform1f(U.uShadowEnabled,1);gl.uniform1f(U.uNight,index===4?1:0);gl.uniform1f(U.uHero,heroActive?1:0);gl.uniform1f(U.uBanquet,index===1?1:0);gl.uniform1f(U.uProvisions,index===2?1:0);gl.uniform1f(U.uScribal,index===3?1:0);gl.uniform1f(U.uThrone,index===5?1:0);gl.uniform1f(U.uDream,index===6||index===7?1:0);
  gl.uniform3fv(U.uStoneCentre,index===7?stonePosition(seqTime):[0,0,0]);gl.uniform3fv(U.uMeteorDir,index===7?meteorDirection(seqTime):[0,-1,0]);gl.uniform1f(U.uKingdom,index===7?1:0);gl.uniform1f(U.uSequence,index===7?seqTime:0);gl.uniform1f(U.uDawn,day);gl.uniform1f(U.uGrowth,index===7?mountainGrowth(seqTime):0);
  if(index===7){gl.bindBuffer(gl.ARRAY_BUFFER,motionBuffer);gl.enableVertexAttribArray(motionAttr);gl.vertexAttribPointer(motionAttr,4,gl.FLOAT,false,16,0);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);}
  else{gl.disableVertexAttribArray(motionAttr);gl.vertexAttrib4f(motionAttr,0,0,0,0);}
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,rockTex);gl.uniform1i(U.uRockTex,2);gl.uniform1f(U.uRockReady,rockReady?1:0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,envTex);gl.uniform1i(U.uEnv,1);gl.uniform1f(U.uEnvReady,envReady?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.uniform1i(U.uShadow,0);
  if(index===7&&kingRanges){
   const r=kingRanges;const drawRange=range=>{if(range.count)gl.drawArrays(gl.TRIANGLES,range.start,range.count)};
   drawRange(r.terrain);
   if(seqTime>=STONE_START&&seqTime<GROWTH_START+.92)drawRange(r.stone);
   if(seqTime>=GROWTH_START)drawRange(r.mountain);
   if(seqTime<GROWTH_START-.15&&heroActive)drawRange(r.hero);
   if(seqTime>=STONE_START&&seqTime<IMPACT+.82)drawRange(r.sparks);
   if(seqTime>=IMPACT&&seqTime<GROWTH_START+.65){drawRange(r.cores);drawRange(r.chaff);}
   gl.depthMask(false);drawRange(r.sky);gl.depthMask(true);
  }else gl.drawArrays(gl.TRIANGLES,0,opaqueCount);
  if(index===6&&opaqueCount<count){gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,opaqueCount,count-opaqueCount);gl.depthMask(true);}
  if(index===5&&opaqueCount<count){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
   gl.drawArrays(gl.TRIANGLES,opaqueCount,count-opaqueCount);gl.depthMask(true);gl.disable(gl.BLEND);
  }
  if(optical){const energy=(seqTime>=STONE_START&&seqTime<IMPACT+.85)?(seqTime<IMPACT?.75:Math.exp(-(seqTime-IMPACT)*3.0)):0;filmPost.end(seqTime,day,energy);host.dataset.filmOptics='ready';}
  if(host.dataset.firstFrame!=='ready'){host.dataset.firstFrame='ready';host.dispatchEvent(new Event('daniel-world-frame'));}
  if(mode==='statue'&&heroActive){
   const levels=[9.10,7.36,5.30,2.25,.42];
   // Keep navigational markers on the edge of the sculpt rather than masking the face and surfaces.
   const widths=[.60,1.69,1.13,1.04,1.04];
   coords=levels.map((y,i)=>project(VP,[Math.cos(theta)*widths[i],.66+y,-Math.sin(theta)*widths[i]]));
   host.querySelectorAll('.statue-point').forEach((b,i)=>{
    const pos=coords[i];if(!pos)return;
    const x=(pos[0]*.5+.5)*host.clientWidth, y=(.5-pos[1]*.5)*host.clientHeight;
    const marker=clamp(x+36,26,host.clientWidth-26);
    const outside=x>host.clientWidth-49||y<57||y>host.clientHeight-66||x<0;
    b.style.left=marker+'px';b.style.top=clamp(y,26,host.clientHeight-26)+'px';b.style.setProperty('--leader',clamp(marker-x-13,0,36)+'px');
    b.classList.toggle('point-outside',outside);b.tabIndex=outside?-1:0
   });
  }
  dirty=settling||focusMoving||t<1||!!enter||(index===7&&seqPlaying);
 }
 const maxAngle=mode==='statue'?PI*4:1.0;
 function rotate(by){targetAngle=mode==='statue'?targetAngle+by:clamp(targetAngle+by,index===0?-.40:index===1?-.55:index===2?-1.11:index===3?-.92:index===4?-.48:index===5?-.42:-maxAngle,index===0?.60:index===1?.90:index===2?.45:index===3?.72:index===4?.65:index===5?.81:maxAngle);dirty=true}
 function setFallback(yes){
  host.classList.toggle('world-illustrated',yes);host.dataset.rendering=yes?'illustrated':'webgl';
  if(yes&&host.dataset.firstFrame!=='ready'){host.dataset.firstFrame='ready';host.dispatchEvent(new Event('daniel-world-frame'));}
  controls.inert=yes;controls.hidden=yes;
  if(yes){silence();stopSequence();if(index===7)film(false);seqConsole.hidden=true;seqQuick.hidden=true;host.classList.remove('world-expanded');const x=controls.querySelector('[data-camera=expand]');x?.setAttribute('aria-pressed','false');x?.setAttribute('aria-label','Expand 3D view');if(mode==='statue')host.querySelectorAll('.statue-point').forEach(btn=>{btn.style.left='50%';btn.style.top='var(--y)';btn.classList.remove('point-outside');btn.tabIndex=0})}
  else dirty=true;
 }
 handlers.push(off(canvas,'webglcontextlost',()=>{
  if(disposed)return;contextLost=true;setFallback(true);
 }));
 handlers.push(off(document,'visibilitychange',()=>{if(document.hidden){silence();seqWall=0;}else dirty=true}));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 handlers.push(off(reduced,'change',e=>{redMotion=e.matches;if(redMotion){launch=0;enter=0;if(index===7)finishSequence();else stopSequence()}dirty=true}));
 handlers.push(off(controls,'click',e=>{
  const b=e.target.closest('[data-camera]');if(!b)return;
  if(b.dataset.camera==='sound'){toggleSound(b);return;}
  if(b.dataset.camera==='left')rotate(-.33);if(b.dataset.camera==='right')rotate(.33);
  if(b.dataset.camera==='plus')targetZoom=clamp(targetZoom*.82,.54,1.6);
  if(b.dataset.camera==='minus')targetZoom=clamp(targetZoom*1.20,.54,1.6);
  if(b.dataset.camera==='expand'){const yes=host.classList.toggle('world-expanded');b.setAttribute('aria-pressed',String(yes));b.setAttribute('aria-label',yes?'Show study information':'Expand 3D view');if(index===7){if(!yes){seekSequence(LENGTH);angle=targetAngle=elevation=targetElevation=0;zoom=targetZoom=1;dirty=true;}updateSequenceUI(true)}if((index===3||index===4||index===5||index===6||index===7)&&mode==='journey'){window.scrollTo({top:0,behavior:'instant'});}}
  if((index===3||index===4||index===5||index===6||index===7)&&mode==='journey'&&host.classList.contains('world-expanded')&&b.dataset.camera!=='sound'&&window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
  if(b.dataset.camera==='reset'){targetAngle=targetElevation=0;targetZoom=1;focusAim=null;focusDistance=1}
  dirty=true;
 }));
 handlers.push(off(seqQuick,'click',showSequence));
 handlers.push(off(playButton,'click',toggleSequence));
 handlers.push(off(filmSound,'click',toggleFilmAudio));
 handlers.push(off(seqConsole.querySelector('.kingdom-skip'),'click',()=>{finishSequence();window.scrollTo({top:0,behavior:'instant'})}));
 handlers.push(off(scrub,'input',()=>seekSequence(Number(scrub.value))));
 handlers.push(off(scrub,'change',keepSequenceInView));

 handlers.push(off(host,'keydown',ev=>{if(index===7&&filmMode&&ev.key==='Escape'){ev.preventDefault();finishSequence();window.scrollTo({top:0,behavior:'instant'});seqQuick.focus({preventScroll:true});}}));
 handlers.push(off(seqConsole,'click',ev=>{const b=ev.target.closest('[data-kingdom-phase]');if(b){seekSequence(CHAPTERS[Number(b.dataset.kingdomPhase)]);keepSequenceInView();targetAngle=targetElevation=angle=elevation=0;targetZoom=zoom=1;dirty=true;}}));
 handlers.push(off(host,'pointerdown',e=>{
  if(index===7||host.classList.contains('world-illustrated')||e.target.closest('button,a,input,select,.journey-copy,.portal-inner'))return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};host.setPointerCapture(e.pointerId);host.classList.add('world-dragging')
 }));
 handlers.push(off(host,'pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;
  rotate(-dx*.007);targetElevation=clamp(targetElevation+dy*.003,-.18,.5);dirty=true;
 }));
 for(const type of ['pointerup','pointercancel','lostpointercapture'])handlers.push(off(host,type,()=>{pointer=null;host.classList.remove('world-dragging')}));
 handlers.push(off(host,'keydown',e=>{if(e.target!==host||index===7)return;if(e.key==='Home'){e.preventDefault();targetAngle=targetElevation=0;targetZoom=1;focusAim=null;focusDistance=1;dirty=true}else if(e.key==='+'||e.key==='='){e.preventDefault();targetZoom=clamp(targetZoom*.82,.54,1.6);dirty=true}else if(e.key==='-'){e.preventDefault();targetZoom=clamp(targetZoom*1.2,.54,1.6);dirty=true}}));
 let observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;dirty=true});observer.observe(host);
 let ro=new ResizeObserver(resize);ro.observe(host);
 host.prepend(wrap);host.append(modelStatus,controls);if(mode==='kingdom')host.after(seqConsole);else host.append(seqConsole);host.classList.add('world-ready','world-'+mode);host.dataset.rendering='webgl';loadScene(index);resize();frame=requestAnimationFrame(draw);
 return {
  change(i){loadScene(i)},
  silence,
  enter(){enter=performance.now();dirty=true},
  selectMaterial(i,focus=false){selected=i;if(focus){focusAim=[9.33,7.78,5.66,2.72,1.58][i];focusDistance=i===0?2.85:i===1?2.4:i===4?3.05:2.1;targetZoom=1;targetElevation=0;}dirty=true},
  dispose(){disposed=true;filmPost?.dispose();silence();closeFilmAudio();cancelAnimationFrame(frame);observer.disconnect();ro.disconnect();handlers.forEach(f=>f());gl.deleteBuffer(buffer);gl.deleteBuffer(motionBuffer);gl.deleteProgram(p);gl.deleteProgram(sp);gl.deleteTexture(shadowTex);gl.deleteTexture(envTex);gl.deleteTexture(rockTex);gl.deleteFramebuffer(shadowFbo);gl.deleteRenderbuffer(shadowDepth);if(!contextLost)gl.getExtension('WEBGL_lose_context')?.loseContext();wrap.remove();modelStatus.remove();controls.remove();seqConsole.remove();host.classList.remove('world-ready','world-'+mode);}
 }
}
