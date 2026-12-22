/* Study 5 – an original, atmospheric interpretation of Daniel's dwelling
   and the city at night. Not a literal reconstruction of his home or a
   representation of the divine revelation. All visible props are 3D. */
import {bevel,ring,rosette} from './banquet.js';
const PI=Math.PI,TAU=PI*2;
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const C={adobe:rgb('aa8d6d'),mortar:rgb('8b755f'),stone:rgb('ac997e'),brick:rgb('ae8b68'),worn:rgb('a28a6d'),earth:rgb('8c775e'),reed:rgb('baa87d'),ochre:rgb('ac8661'),rust:rgb('93634b'),blue:rgb('315375'),blueDark:rgb('263c54'),wood:rgb('705140'),clay:rgb('aa795a'),pot:rgb('9c7457'),leaf:rgb('687356'),bark:rgb('8b7560'),lamp:rgb('ffbb64'),dark:rgb('2d2621'),white:rgb('d7be96')};
const SKY=32,ADOBE=33,FLOOR=34,FIBRE=35,CLAY=36,WOOD=37,GLOW=38,LEAF=39,WATER=40,STONE=41,GLAZE=42,FLAME=8;
let seed=82917;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const tone=(c,k)=>c.map(v=>Math.min(1,v*k));
const unit=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function trim(m,x,y,z,w,h,d,c=C.stone,b=.03){bevel(m,x,y,z,w,h,d,c,STONE,b)}
function brickWall(m,x,y,z,w,h,d,c=C.adobe,detail=true){
 // Mortar core, then worn bevelled courses of sun-dried masonry.
 m.box(x,y+h/2,z,w,h,d,C.mortar,ADOBE);
 if(!detail)return;
 const n=Math.ceil(h/.26),hh=h/n,columns=Math.ceil(w/.68),ww=w/columns;
 for(let j=0;j<n;j++){
  let offset=j%2?ww*.5:0;
  for(let k=-1;k<columns;k++){
   let l=Math.max(-w/2,-w/2+k*ww+offset),r=Math.min(w/2,-w/2+(k+1)*ww+offset);
   if(r-l<.06)continue;
   const col=tone(c,.90+rand()*.17);
   // Identifiable mortar joints, irregular face and rounded corners.
   bevel(m,x+(l+r)/2,y+(j+.5)*hh,z+d/2+.021,r-l-.015,hh-.012,.075,col,ADOBE,.009);
  }
 }
}
function returnWall(m,x,y,z,d,h,w,c=C.adobe){
 const start=m.v.length;brickWall(m,0,y,0,d,h,w,c);
 for(let i=start;i<m.v.length;i+=11){const xx=m.v[i],zz=m.v[i+2],nx=m.v[i+3],nz=m.v[i+5];m.v[i]=x-zz;m.v[i+2]=z+xx;m.v[i+3]=-nz;m.v[i+5]=nx;}
}
function mat(m,x,z,w,d,angle,index){
 const cs=Math.cos(angle),sn=Math.sin(angle);const X=(u,v,y)=>[x+u*cs+v*sn,y,z-u*sn+v*cs];
 // Rounded edges, actual interwoven bands, subtle unevenness and fraying.
 const nx=34,nz=46,base=index===2?rgb('a59272'):index===1?rgb('b19b78'):C.reed,edge=index%2?C.rust:rgb('66665a');
 const P=(i,j)=>{
  let u=w*(i/nx-.5),v=d*(j/nz-.5);
  let curling=index===0?.075*Math.pow(Math.max(0,(i/nx-.82)/.18),2)*Math.pow(Math.max(0,(j/nz-.78)/.22),2):0;
  let y=.05+.005*Math.sin(i*.95+j*.68)+.006*Math.cos(j*.53-i*.42)+curling;
  return X(u,v,y);
 };
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  let border=(i<2||i>=nx-2||j<3||j>=nz-3),stripe=(j===4||j===nz-5||i===3||i===nx-4||(index===2&&(j===12||j===nz-13)));
  let col=tone(border?edge:stripe?C.ochre:base,.95+.09*rand());
  m.quad(P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j),col,FIBRE);
 }
 // Each woven warp ridge is separate geometry, leaving an undulating
 // surface rather than a flat carpet graphic.
 for(let i=0;i<94;i++){
  const u=w*((i+.5)/94-.5),sgn=i%2?1:-1;
  for(let j=0;j<25;j++){
   let a=(j/25-.5)*d,b=((j+1)/25-.5)*d;
   let y=.064+.003*Math.sin(j*2+i*1.9),c=tone(base,.94+.10*rand());
   m.quad(X(u-.004,a,y),X(u-.004,b,y),X(u+.004,b,y+.002),X(u+.004,a,y+.002),c,FIBRE);
  }
  for(const s of [-1,1]){
   const len=.056+rand()*.10,off=(rand()-.5)*.035;
   m.taperBetween(X(u,s*d/2,.045),X(u+off,s*(d/2+len),.025+rand()*.009),.0045,.0019,tone(base,.87+.23*rand()),FIBRE,-1,4);
  }
 }
}
function jar(m,x,y,z,s,col=C.pot,lod=false){
 const p=[[0,0],[.22,.006],[.27,.025],[.28,.065],[.34,.12],[.43,.20],[.48,.32],[.52,.47],[.53,.58],[.52,.69],[.48,.81],[.41,.92],[.33,.99],[.245,1.04],[.202,1.10],[.195,1.17],[.235,1.20],[.258,1.24],[.25,1.27],[.229,1.27],[.209,1.23],[.194,1.18],[.178,1.10],[.21,1.031],[.28,.97],[.34,.88],[.36,.76],[.36,.56],[.18,.12],[0,.08]].map(([r,h])=>[r*s,h*s]);
 m.lathe(x,y,z,lod?p.filter((_,i)=>i%2===0||i===p.length-1):p,col,CLAY,-1,lod?18:64);
 for(const [r,h] of [[.278,.060],[.488,.337],[.527,.62],[.244,1.225]])ring(m,x,y+h*s,z,r*s,.007*s,tone(col,.88),CLAY,lod?14:56);
 // Two ear handles swept from the shoulder; individually curved segments.
 for(const a of [-1,1]){
  let prior=[x+a*.22*s,y+1.08*s,z];
  for(let i=1;i<=(lod?7:16);i++){
   const t=i/(lod?7:16);const next=[x+a*(.22+.42*Math.sin(t*PI)+.16*t)*s,y+(1.08-.40*t)*s,z];
   m.taperBetween(prior,next,.046*s,.047*s,tone(col,.97),CLAY,-1,lod?6:12);prior=next;
  }
 }
}
function bowl(m,x,y,z,s,col){
 m.lathe(x,y,z,[[0,0],[.20,.015],[.24,.03],[.29,.09],[.35,.16],[.39,.22],[.40,.25],[.41,.27],[.395,.283],[.376,.279],[.366,.249],[.33,.175],[.27,.10],[.20,.06],[0,.054]].map(([r,h])=>[r*s,h*s]),col,CLAY,-1,56);
 ring(m,x,y+.264*s,z,.394*s,.008*s,tone(col,.87),CLAY,48);
}
function lamp(m,x,y,z,s=1,angle=0){
 // Hand-pinched terracotta saucer, hollow oil basin and tapering spout.
 const ca=Math.cos(angle),sa=Math.sin(angle);
 const P=(r,a,h)=>{let elong=1+.47*Math.pow(Math.max(0,Math.cos(a)),7);let X=r*Math.cos(a)*elong,Z=r*Math.sin(a)*.86;return[x+s*(X*ca+Z*sa),y+s*h,z+s*(-X*sa+Z*ca)]};
 const prof=[[.0,0],[.115,.004],[.19,.027],[.25,.066],[.28,.112],[.29,.154],[.285,.175],[.266,.183],[.249,.166],[.237,.126],[.195,.084],[.10,.062],[0,.061]];
 const N=68,pts=prof.map(([r,h],j)=>Array.from({length:N},(_,i)=>{let a=i/N*TAU;let nos=1+.011*Math.sin(a*6+j*.22)+.007*Math.cos(a*11);return P(r*nos,a,h+.003*Math.sin(a*9))}));
 for(let j=0;j<prof.length-1;j++)for(let i=0;i<N;i++){
  const k=(i+1)%N,c=tone(C.clay,j>=7?.81:.96+.08*rand());
  m.quad(pts[j][i],pts[j][k],pts[j+1][k],pts[j+1][i],c,CLAY);
 }
 // Dark oil surface below the lip. The wick curls up at the spout.
 for(let i=0;i<48;i++){
  const a=i/48*TAU,b=(i+1)/48*TAU;
  m.tri(P(0,0,.113),P(.217,a,.113),P(.217,b,.113),rgb('514331'),WATER);
 }
 const point=(u,h)=>[x+s*u*ca,y+s*h,z-s*u*sa];
 for(let i=0;i<8;i++){let a=i/8,b=(i+1)/8;m.taperBetween(point(.30+a*.12,.118+a*a*.088),point(.30+b*.12,.118+b*b*.088),.017*s,.013*s,rgb('332519'),FIBRE,-1,8)}
 const f=point(.425,.208),n=22;
 // A pointed, asymmetric luminous envelope with an inner white-yellow core.
 // vPart is normalised height, enabling gentle flame-tip movement.
 const profile=Array.from({length:18},(_,i)=>{let t=i/17;return [.048*Math.pow(Math.sin(PI*t),.81)*(1-.25*t)*s,.255*s*t]});
 const fp=(t,a)=>{const [r,h]=profile[t];return[f[0]+r*Math.cos(a)+h*h*.42,f[1]+h,f[2]+r*.73*Math.sin(a)]};
 for(let i=0;i<17;i++)for(let j=0;j<n;j++){
  const a=j/n*TAU,b=(j+1)/n*TAU;
  let t=i/17,c=t<.12?rgb('ff9f43'):t<.73?rgb('ffe19a'):rgb('ffc46c');
  m.quad(fp(i,a),fp(i,b),fp(i+1,b),fp(i+1,a),c,FLAME);
 }
 m.ellipsoid(f[0],f[1]+.08*s,f[2]+.005*s,.031*s,.076*s,.022*s,rgb('fff1be'),FLAME,-1,0,16,10);
}
function lowStand(m,x,z,h=.43){
 // A modest low stand of unfired bricks with a worn stone cap.
 for(let k=0;k<2;k++)for(let a of [-1,1])m.box(x+a*.18,(k+.5)*h*.39,z,.34,h*.38,.55,tone(C.brick,.89+.13*rand()),ADOBE);
 trim(m,x,h-.04,z,.84,.13,.68,C.stone,.026);
}
function roofHouse(m){
 // Elevated private dwelling: open-air courtyard framed by the adobe home.
 m.box(0,-3.35,2.0,14.4,6.65,13.1,C.adobe,ADOBE);m.box(0,-.17,2,14.7,.33,13.3,C.stone,STONE);
 m.box(0,-.009,2,14.4,.038,13.1,C.earth,FLOOR);
 // Individually weathered, irregular paving stones with bevelled corners.
 // Rows have different depths and staggered joins instead of a modern tile grid.
 for(let J=0,Z=-4.41;Z<8.45;J++){
  const D=Math.min(8.45-Z,.67+rand()*.34);
  for(let i=0,X=-7.13;X<7.13;i++){
   const W=Math.min(7.13-X,.53+rand()*.53),x=X+W/2,z=Z+D/2;
   const Y=.016-rand()*.017,c=tone(C.stone,.93+.15*rand());
   const p=[[-.50*W+.035,-.5*D], [.50*W-.027,-.5*D], [.5*W,-.5*D+.035], [.5*W,.5*D-.04],[.5*W-.038,.5*D],[-.5*W+.041,.5*D],[-.5*W,.5*D-.05],[-.5*W,-.5*D+.04]].map(([a,b])=>[x+a*(.976),Y+.012+rand()*.006,z+b*.976]);
   for(let k=1;k<7;k++)m.tri(p[0],p[k+1],p[k],c,FLOOR);
   for(let k=0;k<8;k++){const q=p[(k+1)%8];m.quad(p[k],q,[q[0],-.016,q[2]],[p[k][0],-.016,p[k][2]],tone(c,.83),FLOOR)}
   X+=W;
  }Z+=D;
 }
 // Low roof parapet preserves the real city vista while giving near/far parallax.
 brickWall(m,0,0,-4.45,14.4,.76,.37,C.adobe);
 trim(m,0,.79,-4.45,14.55,.15,.52,C.stone,.028);
 for(const a of [-1,1]){
  returnWall(m,a*7.02,0,1.95,13.10,.94,.40,C.adobe);
  trim(m,a*7.02,.98,1.95,.51,.15,13.24,C.stone,.027);
 }
 // Sheltered portion of the home to the left. Split walls form a genuine
 // doorway, and a small timber lattice overlooks the courtyard.
 brickWall(m,-5.7,0,-1.26,3.0,3.43,.45,tone(C.adobe,.93));
 brickWall(m,-3.08,0,-1.26,.73,3.43,.45,tone(C.adobe,.96));
 trim(m,-4.03,2.73,-1.26,1.31,.29,.54,C.wood,.023);
 m.box(-4.03,3.19,-1.26,1.54,.55,.45,C.adobe,ADOBE);
 returnWall(m,-7.0,0,2.0,6.45,3.43,.44,C.adobe);
 m.box(-5.11,3.49,1.12,4.13,.28,5.4,C.earth,ADOBE);
 // Door leaf, at an angle behind the lintel; dark interior has real depth.
 for(let i=0;i<5;i++)m.box(-4.65+.045*i,1.17,-1.76+i*.21,.09,2.31,.22,tone(C.wood,.92+.13*rand()),WOOD);
 for(const Y of [.55,1.87])m.box(-4.52,Y,-1.33,.105,.13,.90,C.wood,WOOD);
 m.box(-5.19,1.21,-2.64,3.55,2.45,.28,rgb('46392f'),ADOBE);
 // Coarse reed canopy on irregular timber beams, not a palace ceiling.
 for(let i=0;i<10;i++){
  let z=-.92+i*.44;
  m.taperBetween([-6.95,3.43,z],[-2.57,3.30,z],.095,.061,C.wood,WOOD,-1,10);
 }
 for(let i=0;i<58;i++){
  let X=-6.96+i*.076;
  m.taperBetween([X,3.48,-1.08],[X+.03,3.38,3.46],.024,.019,tone(C.reed,.9+.2*rand()),WOOD,-1,6);
 }
 for(const z of [-.85,3.31]){
  m.taperBetween([-2.65,0,z],[-2.60,3.42,z],.108,.083,C.wood,WOOD,-1,10);
  // Cord wrapping at the post joint.
  for(let j=0;j<7;j++)ring(m,-2.60,3.28+j*.015,z,.09,.006,tone(C.reed,.74),FIBRE,20);
 }
 // Four simple floor places arranged to leave room in the middle.
 mat(m,1.23,2.11,1.65,2.16,-.14,0);
 mat(m,1.21,-1.72,1.47,1.98,.08,1);
 mat(m,-1.04,.22,1.59,2.13,PI*.48,2);
 mat(m,3.43,.23,1.57,2.10,PI*.53,3);
 // Household items rather than ceremonial objects.
 lowStand(m,1.23,.22,.39);lamp(m,1.23,.43,.22,1.13,2.55);
 lowStand(m,-1.24,-2.54,.31);lamp(m,-1.24,.35,-2.54,.83,.38);
 trim(m,-4.75,.28,-.42,.71,.56,.58,C.stone,.035);lamp(m,-4.75,.56,-.42,.75,.22);
 trim(m,4.87,.15,-2.65,.89,.30,.79,C.stone,.035);lamp(m,4.87,.305,-2.65,.88,2.85);
 jar(m,5.61,.025,-1.64,1.07,C.pot);jar(m,6.05,.024,-.45,.78,tone(C.pot,.86));
 bowl(m,4.12,.025,2.31,.87,tone(C.clay,1.02));
 // Small folded linen and a corded basket in the shelter.
 for(let i=0;i<5;i++)bevel(m,-5.50,.16+i*.033,1.65,.80-i*.035,.06,.54-i*.018,tone(C.reed,.95+i*.018),FIBRE,.02);
 jar(m,-5.58,.025,2.78,1.27,tone(C.clay,.89));
 jar(m,-6.18,.025,3.72,.69,tone(C.clay,1.08));
 // Modest wooden bench; hand-shaped legs and dowels.
 bevel(m,-4.75,.47,3.30,1.55,.115,.58,C.wood,WOOD,.025);
 for(const a of [-1,1])for(const b of [-1,1])bevel(m,-4.75+a*.58,.21,3.30+b*.18,.14,.42,.14,C.wood,WOOD,.017);
 for(const Y of [.16,.32])bevel(m,-4.75,Y,3.30,1.30,.075,.10,C.wood,WOOD,.009);
 // Low steps down from the far side of the terrace, mostly seen on orbit.
 for(let i=0;i<8;i++)trim(m,6.8,(-i-.5)*.30,6.90+i*.31,1.42,.30,.66,C.stone,.024);
}
const CITY_Y=-6.64;
function aperture(m,x,y,z,w,h,lit,depth=.09){
 // Recessed opening and irregular ledge; tiny amber core, never a neon window.
 m.box(x,y,z,w+.12,h+.14,depth,C.wood,WOOD);
 m.box(x,y,z+.055,w,h,.035,C.dark,WOOD);
 m.box(x,y-h/2-.065,z+.10,w+.22,.12,.20,C.stone,STONE);
 if(lit){
  const col=rgb('ac6d3c');
  m.box(x,y-h*.18,z+.084,w*.72,h*.51,.014,col,GLOW);
  m.box(x-w*.13,y-h*.30,z+.096,w*.14,h*.24,.016,rgb('ffd194'),GLOW);
  if(w>.65)m.box(x+.09,y,z+.108,.052,h,.065,C.wood,WOOD);
 }
}
function house(m,x,z,w,d,h,lod){
 const c=tone(C.adobe,.73+.27*rand()),Y=CITY_Y;
 m.box(x,Y+h/2,z,w,h,d,c,ADOBE);
 m.box(x,Y+h+.035,z,w+.15,.14,d+.14,tone(C.stone,.83+.13*rand()),STONE);
 const real=lod<2;
 for(const a of [-1,1]){
  m.box(x+a*(w/2-.12),Y+h+.29,z,.25,.55,d+.12,c,ADOBE);
  m.box(x,Y+h+.29,z+a*(d/2-.12),w,.55,.25,c,ADOBE);
 }
 // Smaller upper storey, open roof terraces and roof beams.
 if(rand()<.61){
  const ww=w*(.37+rand()*.22),dd=d*(.40+rand()*.21),H=.9+rand()*1.8,xx=x+(rand()-.5)*(w-ww)*.8,zz=z+(rand()-.5)*(d-dd)*.8;
  m.box(xx,Y+h+H/2,zz,ww,H,dd,tone(c,.94+.13*rand()),ADOBE);
  m.box(xx,Y+h+H+.07,zz,ww+.14,.14,dd+.13,C.stone,STONE);
  if(real)aperture(m,xx,Y+h+H*.49,zz+dd/2+.01,Math.min(.72,ww*.27),.55+rand()*.25,rand()<.43);
 }
 const n=Math.max(1,Math.floor(w/1.7));
 for(let i=0;i<n;i++){
  const X=x-w/2+(i+.5)*w/n,Y2=Y+h*.57;
  const lit=rand()<.41;
  if(real)aperture(m,X,Y2,z+d/2+.012,.45+rand()*.22,.59+rand()*.20,lit);
  else if(lit)m.box(X,Y2,z+d/2+.025,.27,.40,.045,rgb('c6955d'),GLOW);
 }
 if(real){
  aperture(m,x+w*.18,Y+1.0,z+d/2+.02,.72,1.80,rand()<.24);
  if(lod===0){
   for(let i=0;i<Math.ceil(w/.65);i++)m.taperBetween([x-w/2+.25+i*.62,Y+h-.35,z+d/2-.07],[x-w/2+.25+i*.62,Y+h-.35,z+d/2+.26],.05,.05,C.wood,WOOD,-1,6);
   // Some rooftop jars, parapet spouts and reed shade.
   if(rand()<.52)jar(m,x+w*.20,Y+h+.11,z-d*.22,.52,tone(C.pot,.8),true);
   if(rand()<.46){
    const xx=x-w*.28,zz=z+d*.20;
    m.box(xx,Y+h+.74,zz,1.29,.16,1.04,C.reed,FIBRE);
    for(const a of [-1,1])m.box(xx+a*.52,Y+h+.39,zz-.36,.10,.74,.10,C.wood,WOOD);
    for(let k=0;k<7;k++)m.taperBetween([xx-.60+k*.19,Y+h+.83,zz-.51],[xx-.60+k*.19,Y+h+.81,zz+.52],.032,.028,C.wood,WOOD,-1,5);
   }
   // Recessed evening light by the roof access. The little amber part
   // is merely the lamp aperture, surrounded by a dark clay bezel.
   if(rand()<.35){
    const X=x+w*.31,Z=z+d/2+.02;
    m.box(X,Y+h+.23,Z,.27,.16,.13,C.dark,WOOD);
    m.box(X,Y+h+.25,Z+.078,.14,.10,.023,rgb('c68b4c'),GLOW);
   }
  }
 }
}
function battlement(m,x,y,z,w,d,c,step=.85){
 for(let i=0;i<Math.floor(w/step);i++){
  const X=x-w/2+(i+.5)*step;
  for(const a of [-1,1])m.box(X,y+.34,z+a*(d/2-.18),step*.56,.65,.40,c,ADOBE);
 }
 for(let j=1;j<Math.floor(d/step)-1;j++)for(const a of [-1,1])m.box(x+a*(w/2-.18),y+.34,z-d/2+(j+.5)*step,.40,.65,step*.56,c,ADOBE);
}
function tower(m,x,z,w,d,h,blue=false){
 const y=CITY_Y,col=blue?C.blue:C.brick,ma=blue?GLAZE:ADOBE;
 m.box(x,y+h/2,z,w,h,d,col,ma);m.box(x,y+.45,z,w+.26,.90,d+.26,C.stone,STONE);
 m.box(x,y+h-.34,z,w+.28,.27,d+.29,blue?C.blueDark:C.stone,ma);
 for(const a of [-1,1]){
  // Buttresses and vertical recessed panels make the profile recognisable.
  m.box(x+a*(w/2-.36),y+h*.5,z+d/2+.12,.52,h-.46,.43,col,ma);
  m.box(x+a*(w/2-.58),y+h*.47,z+d/2+.36,.095,h*.79,.13,C.ochre,STONE);
 }
 for(const yy of [y+h*.32,y+h*.62,y+h*.88])m.box(x,yy,z+d/2+.15,w-.72,.075,.16,blue?C.ochre:C.stone,STONE);
 battlement(m,x,y+h,z,w+.10,d+.15,col,w>6?1.24:.98);
 if(blue){
  for(let i=0;i<Math.floor(w/.98);i++){
   const X=x-w/2+(i+.5)*.98;
   m.box(X,y+h+.68,z+d/2-.18,.37,.27,.42,C.blue,GLAZE);
   m.box(X,y+h+.84,z+d/2-.18,.23,.12,.38,C.blue,GLAZE);
  }
 }
 for(let i=0;i<3;i++)if(rand()<.72)aperture(m,x+(i-1)*w*.22,y+h*.71,z+d/2+.06,.44,1.16,rand()<.6);
}
function cityGate(m,x,z,s){
 // Fortification opening, aligned to the avenue; actual passage through
 // two towers. A curved arch conceals the masonry above the entry.
 const w=5.4*s,d=5.2*s,h=9.3*s,r=1.90*s,Y=CITY_Y;
 for(const a of [-1,1]){
  const X=x+a*4*s,F=z+d/2+.24*s;
  tower(m,X,z,w,d,h,true);
  for(let row=0;row<3;row++){
   const Y=CITY_Y+(2.15+row*2.12)*s;
   m.box(X,Y,F,3.35*s,1.08*s,.14*s,C.blueDark,GLAZE);
   for(let i=-2;i<=2;i++)rosette(m,X+i*.58*s,Y,F+.085*s,.21*s,C.ochre,STONE,'wall',8);
   for(const k of [-1,1])m.box(X,Y+k*.55*s,F+.08*s,3.48*s,.075*s,.11*s,C.ochre,STONE);
  }
  m.box(X,CITY_Y+9.33*s,F-.08*s,w+.16*s,.19*s,.22*s,C.ochre,STONE);
  const gx=X-a*1.53*s;
  m.box(gx,CITY_Y+3.12*s,F+.30*s,.25*s,.34*s,.13*s,rgb('f3bc76'),GLOW);
  m.box(gx,CITY_Y+2.87*s,F+.27*s,.45*s,.17*s,.25*s,C.stone,STONE);
 }
 const spring=Y+3.7*s;
 for(const a of [-1,1])m.box(x+a*(r+.34*s),Y+1.85*s,z,.66*s,3.7*s,2.1*s,C.blue,GLAZE);
 for(let i=0;i<19;i++){
  const a=i*PI/19,b=(i+1)*PI/19,pt=(rr,t,zz)=>[x+rr*Math.cos(t),spring+rr*Math.sin(t),z+zz];
  const p=[pt(r,a,1.08*s),pt(r,b,1.08*s),pt(r+.32*s,b,1.08*s),pt(r+.32*s,a,1.08*s),pt(r,a,-1.08*s),pt(r,b,-1.08*s),pt(r+.32*s,b,-1.08*s),pt(r+.32*s,a,-1.08*s)];
  for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]])m.quad(...f.map(k=>p[k]),tone(C.blue,.92+.16*rand()),GLAZE);
  m.quad(pt(r+.32*s,a,1.04*s),pt(r+.32*s,b,1.04*s),[x+(r+.32*s)*Math.cos(b),Y+6.9*s,z+1.04*s],[x+(r+.32*s)*Math.cos(a),Y+6.9*s,z+1.04*s],C.blue,GLAZE);
 }
 m.box(x,Y+6.98*s,z,4.8*s,.32*s,2.35*s,C.blueDark,GLAZE);
 for(let i=-2;i<=2;i++)m.box(x+i*.83*s,Y+7.37*s,z,.47*s,.52*s,2.09*s,C.blue,GLAZE);
}
function ziggurat(m,x,z,s){
 const y=CITY_Y,baseW=27*s,baseD=21.1*s;
 let H=y;
 for(let k=0;k<6;k++){
  const w=baseW-k*3.52*s,d=baseD-k*2.74*s,h=(2.85-.17*k)*s,cc=tone(C.brick,.88+.018*k);
  m.box(x,H+h/2,z,w,h,d,cc,ADOBE);
  m.box(x,H+h-.10*s,z,w+.25*s,.30*s,d+.25*s,C.stone,STONE);
  for(const a of [-1,1])for(let j=0;j<Math.floor(d/1.6/s);j++){
   m.box(x+a*(w/2+.055*s),H+h*.43,z-d/2+(j+.45)*1.62*s,.14*s,h*.76,.35*s,tone(cc,.86),ADOBE);
  }
  for(let j=0;j<Math.floor(w/1.8/s);j++)m.box(x-w/2+(j+.45)*1.80*s,H+h*.43,z+d/2+.08*s,.42*s,h*.76,.16*s,tone(cc,.92),ADOBE);
  // Each tier is reached by the continuation of a central stone stair.
  const sw=4.8*s-k*.27*s,N=12,front=z+d/2;
  for(let i=0;i<N;i++){
   let t=i/N,run=(1-t)*2.6*s;
   m.box(x,H+h*(i+.5)/N,front+.40*s+run,sw,h/N+.010*s,(2.6/N+.22)*s,C.stone,STONE);
  }
  for(const a of [-1,1])m.taperBetween([x+a*(sw/2+.07*s),H+.16*s,front+3.02*s],[x+a*(sw/2+.07*s),H+h+.17*s,front+.37*s],.13*s,.13*s,C.stone,STONE,-1,6);
  H+=h;
 }
 const w=5.5*s,d=4.35*s,h=3.1*s;
 m.box(x,H+h/2,z,w,h,d,C.blue,GLAZE);m.box(x,H+h,z,w+.30*s,.35*s,d+.35*s,C.ochre,STONE);
 for(const a of [-1,1])m.box(x+a*(w/2-.22*s),H+h*.5,z+d/2+.22*s,.30*s,h,.40*s,C.ochre,STONE);
 aperture(m,x,H+1.23*s,z+d/2+.04*s,1.55*s,2.3*s,true);
}
function palace(m,x,z,s){
 // Monumental palace behind the houses, terraces and two taller towers.
 const Y=CITY_Y,w=24*s,d=14*s,cc=tone(C.brick,.92);
 m.box(x,Y+2.9*s,z,w,5.8*s,d,cc,ADOBE);
 m.box(x,Y+5.8*s,z,w+.32*s,.31*s,d+.30*s,C.stone,STONE);
 battlement(m,x,Y+5.96*s,z,w,d,cc,1.25*s);
 for(const a of [-1,1]){
  tower(m,x+a*9.3*s,z+d*.34,5.8*s,5.3*s,10*s,true);
  m.box(x+a*4.6*s,Y+1.8*s,z+d/2+.1*s,5.1*s,3.6*s,.24*s,C.blue,GLAZE);
  for(let i=0;i<4;i++)aperture(m,x+a*(2.8+i*1.32)*s,Y+4.58*s,z+d/2+.10*s,.63*s,1.03*s,i%2===0);
 }
 m.box(x,Y+7.15*s,z-2.8*s,13*s,2.9*s,6.8*s,cc,ADOBE);
 m.box(x,Y+8.72*s,z-2.8*s,13.34*s,.29*s,7.15*s,C.stone,STONE);
 for(let i=0;i<7;i++){
  const X=x+(i-3)*1.80*s;
  m.box(X,Y+7.13*s,z+.65*s,.29*s,2.94*s,.40*s,C.stone,STONE);
  if(i<6)aperture(m,X+.9*s,Y+7.22*s,z+.66*s,.76*s,1.51*s,i%3!==1);
 }
 for(const a of [-1,1])for(let i=0;i<4;i++){
  const X=x+a*(3.2+i*1.35)*s;
  rosette(m,X,Y+3.53*s,z+d/2+.27*s,.26*s,C.ochre,STONE,'wall',8);
 }
 battlement(m,x,Y+8.90*s,z-2.8*s,13*s,7*s,cc,1.18*s);
 // Entry front, lined with imposing glazed jambs and lit thresholds.
 m.box(x,Y+1.9*s,z+d/2+.22*s,3.0*s,3.8*s,.26*s,C.dark,WOOD);
 for(const a of [-1,1])m.box(x+a*1.75*s,Y+2.0*s,z+d/2+.28*s,.42*s,4*s,.42*s,C.blue,GLAZE);
 m.box(x,Y+4.11*s,z+d/2+.24*s,4.1*s,.32*s,.42*s,C.blue,GLAZE);
}
function palm(m,x,z,y,h){
 // The near date palms have separate upward spears, arcing mature fronds,
 // hanging older fronds and dense, tapering, individually folded leaflets.
 let a=[x,y,z];const N=22,near=h>9.;
 for(let i=1;i<=N;i++){
  let f=i/N,p=[x+.70*Math.sin(f*1.6),y+h*f,z+.29*Math.sin(f*2.4)],r=h*.027*(1-.27*f);
  m.taperBetween(a,p,r*1.035,r,C.bark,WOOD,-1,12);
  if(near){
   for(let k=0;k<10;k++){
    let t=k*TAU/10+i*.21;
    const P=(rr,hh,theta)=>[p[0]+rr*Math.cos(theta),p[1]+hh,p[2]+rr*Math.sin(theta)];
    const mid=P(r*1.08,-.02,t);
    m.tri(P(r,-.19,t-.28),mid,P(r,-.19,t+.28),tone(C.bark,.81+.24*rand()),WOOD);
    m.tri(P(r,-.19,t-.28),P(r*1.014,-.28,t),P(r,-.19,t+.28),tone(C.bark,.78),WOOD);
   }
  }else ring(m,p[0],p[1],p[2],r,.009,tone(C.bark,.83),WOOD,10);
  a=p;
 }
 const count=near?24:10,segments=near?24:10;
 for(let j=0;j<count;j++){
  const t=j/count,inner=j<7,mid=j>=7&&j<15;
  const ang=j*2.399963+(rand()-.5)*.34,dir=[Math.cos(ang),0,Math.sin(ang)],side=[-Math.sin(ang),0,Math.cos(ang)];
  const len=h*((inner?.23:mid?.43:.38)+rand()*.096);
  const lift=h*(inner?.29:mid?.155:.085)+rand()*.14,drop=h*(inner?.025:mid?.080:.23);
  let prev=a;
  for(let k=1;k<=segments;k++){
   const f=k/segments,cur=[a[0]+dir[0]*len*f,a[1]+lift*Math.sin(f*PI*.89)-drop*f*f,a[2]+dir[2]*len*f];
   const along=unit(sub(cur,prev)),w=len*(.21*Math.pow(Math.sin(f*PI),.64)+.038)*(inner?.76:1.);
   if(near)m.taperBetween(prev,cur,.021*h/5*(1-f)+.004,.018*h/5*(1-f)+.003,tone(C.leaf,1.15),LEAF,-1,5);else m.tri(prev,cur,[cur[0]+side[0]*.028,cur[1],cur[2]+side[2]*.028],C.leaf,LEAF);
   for(const s of [-1,1]){
    const yaw=(rand()-.5)*.035,root=[cur[0]+side[0]*s*.014,cur[1],cur[2]+side[2]*s*.014];
    const tip=[cur[0]+side[0]*s*w+dir[0]*(len*.105+yaw),cur[1]-w*(inner?.10:.22),cur[2]+side[2]*s*w+dir[2]*(len*.105+yaw)];
    const midP=[cur[0]+side[0]*s*w*.51+dir[0]*len*.047,cur[1]-.043*w,cur[2]+side[2]*s*w*.51+dir[2]*len*.047];
    const width=len*(near?.033:.047)*(1-.43*f);
    const l=midP.map((v,i)=>v-along[i]*width),r=midP.map((v,i)=>v+along[i]*width),ridge=[midP[0],midP[1]+.027*w,midP[2]];
    const c=tone(C.leaf,(inner?1.12:mid?.98:.76)+rand()*.20);
    if(near){m.tri(root,l,ridge,c,LEAF);m.tri(l,tip,ridge,c,LEAF);m.tri(root,ridge,r,tone(c,.85),LEAF);m.tri(ridge,tip,r,tone(c,.85),LEAF);}else{m.tri(root,l,tip,c,LEAF);m.tri(root,tip,r,tone(c,.86),LEAF);}
   }prev=cur;
  }
 }
 // Rough, interlocking bases of the dead fronds at the crown.
 for(let i=0;i<14;i++){
  const t=i*TAU/14;let b=[a[0]+.34*Math.cos(t),a[1]-.44,a[2]+.34*Math.sin(t)],e=[a[0]+.15*Math.cos(t),a[1]+.15,a[2]+.15*Math.sin(t)];
  m.taperBetween(b,e,.10,.07,tone(C.bark,.75+.16*rand()),WOOD,-1,8);
 }
}
function avenue(m){
 // A winding canal on the right catches moonlight, with small embankments.
 // The ground plate is under water; banks are real stone geometry.
 const y=CITY_Y+.045; const riverX=z=>25.3+3.15*Math.sin(z*.06);
 for(let z=-106;z<-8;z+=2.6){
  const a=riverX(z),b=riverX(z+2.6),w=4.6;
  m.quad([a-w,y,z],[a+w,y,z],[b+w,y,z+2.6],[b-w,y,z+2.6],rgb('68798a'),WATER);
  for(const s of [-1,1]){
   const A=a+s*w,B=b+s*w;
   m.quad([A,y+.08,z],[B,y+.08,z+2.6],[B+s*.32,y+.08,z+2.6],[A+s*.32,y+.08,z],C.stone,STONE);
   m.quad([A,y,z],[A,y+.08,z],[B,y+.08,z+2.6],[B,y,z+2.6],C.stone,STONE);
  }
 }
 for(const z of [-24,-59,-85]){
  const x=riverX(z);
  m.box(x,CITY_Y+.25,z,10.1,.50,2.72,C.stone,STONE);
  for(const a of [-1,1])m.box(x,CITY_Y+.61,z+a*1.29,10.1,.50,.24,C.brick,ADOBE);
 }
 // Broad processional road, stones only indicated at the nearer end.
 m.box(3.9,CITY_Y+.015,-52,5.9,.03,99,C.stone,FLOOR);
 for(let i=0;i<13;i++)for(const a of [-1,1]){
  const x=3.9+a*3.15,z=-13-i*6.3;
  m.box(x,CITY_Y+.24,z,.30,.48,.30,C.stone,STONE);
  m.box(x,CITY_Y+.53,z,.20,.11,.20,rgb('c38a50'),GLOW);
 }
 return riverX;
}
export function buildNightDwelling(m){
 seed=82917;
 roofHouse(m);
 // Tall date palms immediately beyond the parapet create silhouette layers.
 palm(m,12.2,-12.4,CITY_Y,12.0);palm(m,-11.5,-9.25,CITY_Y,11.5);
 // Moon shadows are important for the dwelling and the foreground palms,
 // not for every distant house: keeps the texture sharp and frame cost low.
 m.banquetShadowCount=m.v.length/11;
 // Terrain and irregularly laid-out blocks extend well into the horizon.
 m.box(0,CITY_Y-.16,-52,153,.31,122,C.earth,FLOOR);
 const riverX=avenue(m);
 for(let j=0;j<15;j++)for(let i=0;i<15;i++){
  const z=-13.6-j*6.65+(rand()-.5)*1.4,x=-51+i*7.2+(rand()-.5)*1.5;
  const w=4.3+rand()*2.25,d=4.45+rand()*1.39;
  if(Math.abs(x-3.9)<5.25||Math.abs(x-riverX(z))<8.05)continue;
  if(Math.abs(x-17.5)<15&&Math.abs(z+79)<14.5)continue;
  if(Math.abs(x+20)<15&&Math.abs(z+48)<10.7)continue;
  if(Math.abs(x-3.9)<12&&Math.abs(z+38)<5.9)continue;
  if(Math.abs(x)<9.2&&z>-15.8)continue;
  if(rand()<.10)continue;
  const h=2.6+rand()*2.8+(j>3?rand()*1.4:0);
  house(m,x,z,w,d,h,j<3?0:j<7?1:2);
  if(rand()<.052&&j<6)palm(m,x+w*.55,z-d*.44,CITY_Y,4.6+rand()*2.2);
 }
 for(const a of [-1,1]){
  for(let j=0;j<13;j++)for(let k=0;k<3;k++){
   const x=a*(55.7+k*6.7)+(rand()-.5)*.8,z=-15-j*7.2+(rand()-.5)*.8;
   house(m,x,z,4.5+rand()*1.55,4.1+rand()*1.25,2.6+rand()*2.0,2);
  }
  for(let j=0;j<7;j++){
   const z=-19-j*13.5;
   m.box(a*75.5,CITY_Y+2.20,z,1.8,4.4,13.6,tone(C.brick,.77+.11*rand()),ADOBE);
   m.box(a*75.5,CITY_Y+4.50,z,2.0,.24,13.7,C.stone,STONE);
   m.box(a*75.5,CITY_Y+2.72,z-6.2,3.35,5.44,3.5,C.brick,ADOBE);
  }
 }
 cityGate(m,3.9,-38.7,1.05);
 // Connect the gate to substantial masonry walls with regular buttresses.
 for(const a of [-1,1]){
  let xx=3.9+a*22.7;
  m.box(xx,CITY_Y+2.65,-39.0,34.7,5.3,2.35,C.brick,ADOBE);
  m.box(xx,CITY_Y+5.27,-39.0,34.9,.24,2.64,C.stone,STONE);
  for(let k=0;k<18;k++)m.box(xx-16.2+k*1.88,CITY_Y+5.70,-37.82,.65,.78,.57,C.brick,ADOBE);
  for(let k=0;k<7;k++)m.box(xx-14.4+k*4.8,CITY_Y+2.83,-37.73,1.0,5.66,1.20,C.brick,ADOBE);
 }
 palace(m,-20,-48,1.05);ziggurat(m,17.5,-79,1.32);
 // Distant outer wall behind the central monumental buildings.
 for(let k=0;k<9;k++){
  const x=-58+k*14.6;
  m.box(x,CITY_Y+3.4,-111,14.8,6.8,2.5,tone(C.brick,.76+.13*rand()),ADOBE);
  tower(m,x-6.8,-110,4.2,4.7,8.4,false);
 }
 // Sphere viewed from its interior. The shader calculates a world-space
 // moon, star field and subtly drifting layered clouds from the view ray.
 m.ellipsoid(0,0,0,136,136,136,[1,1,1],SKY,-1,0,48,26);
}
