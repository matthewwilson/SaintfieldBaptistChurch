/* A small palace provisioning room for Study 3. Not a literal reconstruction
   of the meeting; the table contrasts appointed provisions with the simple
   alternative mentioned in the study. All props are actual three-dimensional
   geometry, including the separate pulses and the open vessels. */
import { palaceColours as C, palaceMaterials as M, bevel, tube, ring, rosette, cup, bowl, plate, ewer, bread, grapes, fruit, oilLamp, resetPalaceProps } from './banquet.js';
const PI=Math.PI,TAU=PI*2;
const rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const T={clay:rgb('ad8564'),buff:rgb('b5916f'),darkClay:rgb('866044'),interior:rgb('755844'),wall:rgb('88735b'),stone:rgb('aa967d'),wood:rgb('695040'),woodLight:rgb('805c3e'),linen:rgb('aa9a7f'),fibre:rgb('ad8d55'),water:rgb('849392'),blue:rgb('294b62'),red:rgb('723c36')};
const WICKER=15,PULSE=18,WATER=20;
let seed=39081;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const tone=(c,k)=>c.map(v=>Math.min(1,k*v));
const unit=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Slightly asymmetric, wheel-thrown ceramic. The rings have a coherent smooth
// surface normal, while the turn marks sit in the shape rather than on a decal.
function wheel(m,x,y,z,profile,color,n=64,irregularity=.011){
 const nr=profile.length,points=[],ns=[];
 for(let k=0;k<nr;k++){const [r,h]=profile[k];for(let j=0;j<n;j++){const a=j/n*TAU;
  const variation=1+irregularity*(.61*Math.sin(3*a+1.7*h)+.39*Math.sin(7*a+3*h));
  points.push([x+r*variation*Math.cos(a),y+h+irregularity*r*.31*Math.sin(5*a+.8*h),z+r*variation*Math.sin(a)])
 }}
 for(let k=0;k<nr;k++)for(let j=0;j<n;j++){
  const tangent=sub(points[k*n+(j+1)%n],points[k*n+(j+n-1)%n]);
  const vert=sub(points[Math.min(nr-1,k+1)*n+j],points[Math.max(0,k-1)*n+j]);
  let nn=unit(cross(vert,tangent));if(Math.hypot(...nn)<.1)nn=[0,k===0?-1:1,0];ns.push(nn);
 }
 for(let k=0;k<nr-1;k++)for(let j=0;j<n;j++){
  const q=[k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j];
  const c=tone(color,.98+.035*Math.sin(k*.56)+.022*Math.cos(k*1.3));
  m.tri(points[q[0]],points[q[2]],points[q[1]],c,M.clay,-1,[ns[q[0]],ns[q[2]],ns[q[1]]]);
  m.tri(points[q[0]],points[q[3]],points[q[2]],c,M.clay,-1,[ns[q[0]],ns[q[3]],ns[q[2]]]);
 }
}
function plainBowl(m,x,y,z,s,c=T.clay){
 const p=[[0,0],[.24,0],[.29,.015],[.29,.042],[.27,.065],[.31,.075],[.38,.112],[.44,.16],[.50,.215],[.54,.27],[.568,.32],[.579,.355],[.576,.375],[.565,.385],[.548,.38],[.535,.36],[.520,.32],[.49,.274],[.45,.23],[.39,.18],[.30,.133],[.20,.105],[.08,.097],[0,.097]];
 wheel(m,x,y,z,p.map(([r,h])=>[r*s,h*s]),c,64,.014);
 for(const [r,h] of [[.304,.082],[.466,.188],[.54,.265]])ring(m,x,y+h*s,z,r*s,.004*s,tone(c,.91),M.clay,48);
}
function pitcher(m,x,y,z,s,c=T.buff){
 const p=[[0,0],[.26,0],[.29,.018],[.30,.05],[.285,.09],[.30,.15],[.37,.23],[.435,.32],[.49,.42],[.52,.53],[.529,.63],[.514,.75],[.469,.86],[.40,.95],[.31,1.03],[.235,1.11],[.190,1.20],[.186,1.29],[.205,1.36],[.255,1.40],[.273,1.44],[.268,1.47],[.244,1.48],[.225,1.465],[.211,1.43],[.172,1.35],[.155,1.27],[.159,1.20],[.21,1.11],[.29,1.035],[.35,.955]];
 wheel(m,x,y,z,p.map(([r,h])=>[r*s,h*s]),c,80,.012);
 for(const [r,h] of [[.296,.053],[.436,.323],[.513,.736],[.401,.951],[.187,1.243],[.267,1.453]])ring(m,x,y+h*s,z,r*s,.006*s,tone(c,.84),M.clay,60);
 // Broad strap handle swept out from shoulder to neck; the joints are blended.
 const pts=[];for(let i=0;i<=28;i++){let t=i/28;pts.push([x+s*(.17+.56*Math.sin(PI*t)+.30*t),y+s*(1.30-.645*t),z-.085*s])}
 tube(m,pts,t=>s*(.052+.015*Math.sin(PI*t)),tone(c,.92),M.clay,18);
 for(const t of [0,1])m.ellipsoid(...pts[t?pts.length-1:0],.108*s,.10*s,.080*s,c,M.clay,-1,0,22,12);
 // Water visible inside the opening rather than a solid colour blocking the lip.
 water(m,x,y+1.262*s,z,.147*s);
}
function water(m,x,y,z,r){
 const ns=52,rows=7;
 const p=(a,f)=>[x+r*f*Math.cos(a),y+.0014*Math.sin(a*4+f*10)*f+.004*Math.pow(f,9),z+r*f*Math.sin(a)];
 for(let k=0;k<rows;k++)for(let j=0;j<ns;j++){let a=j/ns*TAU,b=(j+1)/ns*TAU,f=k/rows,g=(k+1)/rows;
  m.quad(p(a,f),p(b,f),p(b,g),p(a,g),T.water,WATER)}
}
function waterCup(m,x,y,z,s){
 const p=[[0,0],[.16,0],[.19,.015],[.192,.044],[.205,.115],[.232,.21],[.251,.31],[.26,.348],[.26,.367],[.248,.377],[.233,.369],[.229,.348],[.220,.31],[.201,.21],[.178,.126],[.151,.078],[0,.073]];
 wheel(m,x,y,z,p.map(([a,b])=>[a*s,b*s]),T.buff,56,.012);water(m,x,y+.314*s,z,.219*s);
}
function grain(m,x,y,z,s,type,c,angle){
 // Actual, gently flattened lentils and irregular rounded seed shapes.
 let rx=s*(type===0?1.1:1),ry=s*(type===0?.39:.72),rz=s*(type===0?.86:.93);
 const n=type===0?10:12,k=type===0?5:7,cs=Math.cos(angle),sn=Math.sin(angle);
 const p=(a,b)=>{let q=1+.045*Math.sin(a*3+b*5)+.025*Math.cos(a*7),X=Math.cos(a)*Math.cos(b)*rx*q,Z=Math.sin(a)*Math.cos(b)*rz*q,Y=Math.sin(b)*ry*q;
  return [[x+X*cs-Z*sn,y+Y,z+X*sn+Z*cs],unit([Math.cos(a)*Math.cos(b)*cs/rx-Math.sin(a)*Math.cos(b)*sn/rz,Math.sin(b)/ry,Math.cos(a)*Math.cos(b)*sn/rx+Math.sin(a)*Math.cos(b)*cs/rz])]};
 for(let i=0;i<n;i++)for(let j=0;j<k;j++){
  let a=i/n*TAU,b=(i+1)/n*TAU,u=j/k*PI-PI/2,v=(j+1)/k*PI-PI/2;const q=[p(a,u),p(b,u),p(b,v),p(a,v)];
  m.tri(q[0][0],q[2][0],q[1][0],c,PULSE,-1,[q[0][1],q[2][1],q[1][1]]);m.tri(q[0][0],q[3][0],q[2][0],c,PULSE,-1,[q[0][1],q[3][1],q[2][1]]);
 }
}
function pulseBowl(m,x,y,z,s,type=0){
 const c=type===0?T.darkClay:T.clay;plainBowl(m,x,y,z,s,c);
 const palette=(type===0?['876b41','9b834e','ad9465','6b593c','7d7547','a9986e','79603a']:['a79763','80844c','8d8c57','c1aa72','716a3b','aaa06e']).map(rgb);
 // Continuous mound just under the densely modelled top grains, giving a
 // natural depth when the viewer moves round or zooms into the bowl.
 m.ellipsoid(x,y+.271*s,z,.491*s,.102*s,.491*s,palette[0],PULSE,-1,0,48,12);
 const N=type===0?352:220;
 for(let i=0;i<N;i++){
  let f=Math.sqrt((i+.5)/N),a=i*2.399963+rand()*.19,rad=.493*s*f;
  let X=x+rad*Math.cos(a),Z=z+rad*Math.sin(a),Y=y+s*(.266+.11*Math.sqrt(Math.max(0,1-f*f))+.012*(rand()-.5));
  const kind=rand()>(type===0?.44:.76)?1:0,sz=(.026+rand()*.012)*s;
  grain(m,X,Y,Z,sz,kind,palette[Math.floor(rand()*palette.length)],rand()*TAU)
 }
}
function scoop(m,x,y,z){
 // Shallow concave wooden measure with a broad rounded handle.
 m.lathe(x,y,z,[[0,0],[.17,.012],[.22,.055],[.25,.12],[.26,.16],[.249,.17],[.232,.157],[.21,.105],[.16,.069],[0,.052]],T.woodLight,M.wood,-1,48,.64);
 bevel(m,x-.325,y+.067,z,.39,.065,.12,T.woodLight,M.wood,.025);m.ellipsoid(x-.52,y+.066,z,.09,.033,.065,T.woodLight,M.wood,-1,0,16,7);
 for(let i=0;i<18;i++){let f=Math.sqrt((i+.5)/18),a=i*2.4;grain(m,x+f*.13*Math.cos(a),y+.111,z+f*.09*Math.sin(a),.021+.008*rand(),0,rgb('ab8f5d'),rand()*TAU)}
}
function textile(m,x,z,w,d,y,c,border){
 const nx=25,nz=17,pt=(i,j)=>[x-w/2+i/nx*w,y+.008*Math.sin(i*.7+j*.7)+.006*Math.sin(j*1.1-i*.45),z-d/2+j/nz*d];
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let cc=border&&(j===1||j===nz-2||i===1||i===nx-2)?border:c;m.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),cc,M.cloth)}
 // Individual fibres at the short edges of the cloth.
 for(const sign of [-1,1])for(let j=0;j<40;j++){let Z=z-d/2+j*d/39,X=x+sign*w/2;m.taperBetween([X,y+.006,Z],[X+sign*(.055+rand()*.031),y+.001,Z+(rand()-.5)*.015],.005,.0025,c,M.cloth,-1,5)}
}
function basket(m,x,y,z,s,c=T.fibre){
 const P=[[0,0],[.32,0],[.34,.035],[.39,.12],[.44,.27],[.45,.40],[.44,.46],[.415,.457],[.41,.39],[.39,.25],[.32,.105],[.26,.052],[0,.05]];
 m.lathe(x,y,z,P.map(([r,h])=>[r*s,h*s]),tone(c,.78),WICKER,-1,40);
 // Slightly interlaced reeds, with physically raised coil edges.
 const coils=s>.95?14:11,div=s>.95?48:36,stakes=s>.95?22:16;
 for(let row=0;row<coils;row++){let t=row/(coils-1),h=.035+.421*t,r=.34+.112*Math.sin(t*PI*.88);let pts=[];for(let i=0;i<=div;i++){let a=i/div*TAU,dr=.007*Math.sin(a*16+row*PI);pts.push([x+(r+dr)*s*Math.cos(a),y+(h+.005*Math.sin(a*16))*s,z+(r+dr)*s*Math.sin(a)])}
  tube(m,pts,.013*s,tone(c,.84+rand()*.30),WICKER,5)}
 for(let j=0;j<stakes;j++){let a=j/stakes*TAU,pts=[];for(let k=0;k<=10;k++){let f=k/10,r=.34+.11*Math.sin(f*PI*.88)+.009*Math.cos(f*PI*13+j*PI);pts.push([x+r*s*Math.cos(a),y+(.035+.421*f)*s,z+r*s*Math.sin(a)])}tube(m,pts,.009*s,tone(c,.76+rand()*.15),WICKER,5)}
 ring(m,x,y+.465*s,z,.444*s,.024*s,c,WICKER,52);
}
function stool(m,x,z,s=1){
 const w=.88*s,d=.72*s,h=.74*s;for(const a of [-1,1])for(const b of [-1,1]){
  bevel(m,x+a*.34*s,h*.45,z+b*.26*s,.115*s,h*.89,.115*s,T.wood,M.wood,.021*s);
 }
 bevel(m,x,h,z,w,.145*s,d,T.woodLight,M.wood,.03*s);
 // Leather and reed seat with understated bindings.
 bevel(m,x,h+.084*s,z,.80*s,.075*s,.64*s,rgb('8b724e'),WICKER,.018*s);
 for(let i=0;i<10;i++){let zz=z-.29*s+i*.064*s;m.box(x,h+.126*s,zz,.75*s,.008*s,.018*s,T.fibre,WICKER)}
 for(const a of [-1,1]){m.box(x,h*.30,z+a*.26*s,.69*s,.065*s,.06*s,T.wood,M.wood);m.box(x+a*.34*s,h*.30,z,.06*s,.065*s,.53*s,T.wood,M.wood)}
}
function table(m){
 const w=6.45,d=2.68,y=1.47;
 // Heavy, simple worktable. Visible end grain, planks, dowels and joinery.
 for(let i=0;i<6;i++)bevel(m,0,y-.106,-d/2+(i+.5)*d/6,w,.208,d/6-.010,tone(T.woodLight,.78+rand()*.18),M.wood,.035);
 for(const s of [-1,1]){
  bevel(m,0,y-.285,s*(d/2-.15),w-.22,.27,.18,T.wood,M.wood,.024);
  bevel(m,s*(w/2-.16),y-.285,0,.18,.27,d-.30,T.wood,M.wood,.024);
  for(const t of [-1,1]){const X=s*(w/2-.33),Z=t*(d/2-.30);
   bevel(m,X,.61,Z,.23,1.22,.23,T.wood,M.wood,.035);
   bevel(m,X,.078,Z,.27,.16,.27,tone(T.wood,.77),M.wood,.025);
   m.ellipsoid(X,y-.29,Z+t*.103,.046,.046,.016,tone(T.woodLight,.72),M.wood,-1,0,12,6);
  }
  m.box(0,.43,s*(d/2-.30),w-.65,.13,.13,T.wood,M.wood);
  m.box(s*(w/2-.33),.43,0,.13,.13,d-.60,T.wood,M.wood)
 }
 // The prepared royal fare occupies a darker decorative cloth; the plain
 // vessels stand directly on a small undyed cloth at the nearer end.
 textile(m,-1.73,-.11,2.73,1.89,y+.012,T.red,C.gold);
 textile(m,1.51,.34,2.57,1.53,y+.011,T.linen,null);
 const top=y+.032;
 ewer(m,-2.39,top,-.53,.85,C.bronze,M.bronze);
 cup(m,-.63,top,-.62,.77,C.gold,M.gold);
 bowl(m,-1.42,top,-.39,.77,C.silver,M.silver);
 grapes(m,-1.52,top+.31,-.38,.66);fruit(m,-1.04,top+.29,-.39,.82,0);
 plate(m,-1.85,top,.63,.95,C.gold,M.bronze);bread(m,-2.00,top+.23,.55,.88);bread(m,-1.62,top+.23,.65,1.0);
 fruit(m,-.91,top+.176,.69,.76,2);
 // Daniel's simple alternative is deliberately closest to the camera.
 pitcher(m,2.11,top,-.55,.94,T.buff);
 pulseBowl(m,.90,top,.58,1.14,0);
 pulseBowl(m,.66,top,-.65,.75,1);
 waterCup(m,2.26,top,.55,1.02);
 scoop(m,1.60,top,1.05);
 // Small stacked dishes and a single lamp give the worktable a lived-in feel.
 plainBowl(m,-.22,top,-1.02,.49,T.darkClay);plainBowl(m,-.22,top+.147,-1.02,.49,T.clay);
 oilLamp(m,-.26,top,.01,.65);
 stool(m,-1.76,-2.24,1);stool(m,2.49,2.44,.95);
 textile(m,2.49,2.43,1.30,1.13,.010,tone(T.fibre,.61),tone(T.fibre,.82));
}
function archOpening(m,x,z,r,spring,depth,c){
 for(let j=0;j<52;j++){let a=j/52*PI,b=(j+1)/52*PI;
  const p=(R,t,Z)=>[x+R*Math.cos(t),spring+R*Math.sin(t),Z];
  m.quad(p(r,a,z),p(r+.27,a,z),p(r+.27,b,z),p(r,b,z),tone(c,.91+.09*Math.sin(Math.floor(j/3)*1.87)),M.plaster);
  if(j%3===0)m.quad(p(r+.013,a,z+.006),p(r+.259,a,z+.006),p(r+.259,a+.014,z+.006),p(r+.013,a+.014,z+.006),tone(T.darkClay,.80),M.plaster);
  m.quad(p(r,a,z),p(r,b,z),p(r,b,z-depth),p(r,a,z-depth),tone(c,.87),M.plaster);
  const u=r+.27;
  m.quad(p(u,a,z),p(u,b,z),[x+u*Math.cos(b),5.60,z],[x+u*Math.cos(a),5.60,z],T.wall,M.plaster)
 }
}
function jar(m,x,y,z,s,c=T.clay){
 const p=[[0,0],[.19,0],[.26,.032],[.30,.12],[.42,.26],[.48,.43],[.47,.63],[.40,.83],[.29,.95],[.20,1.03],[.18,1.13],[.21,1.16],[.23,1.20],[.222,1.23],[.198,1.22],[.172,1.16],[.15,1.10],[.18,1.0]];
 wheel(m,x,y,z,p.map(([r,h])=>[r*s,h*s]),c,40,.01);
 for(const [r,h] of [[.411,.254],[.48,.43],[.401,.831],[.218,1.18]])ring(m,x,y+h*s,z,r*s,.004*s,tone(c,.84),M.clay,32);
}
function shelf(m,x,z){
 // Wall-niche storage racks with real depth, shadowed jars and woven baskets.
 const y=2.34,w=3.06;
 for(let j=0;j<8;j++){let X=x-w/2+(j+.5)*w/8;bevel(m,X,y,z+.02,w/8-.014,4.26,.14,tone(T.wood,.69+rand()*.16),M.wood,.023)}
 for(const sign of [-1,1])bevel(m,x+sign*1.54,y,z+.36,.14,4.28,.80,T.wood,M.wood,.03);
 for(const h of [.32,1.48,2.67,3.87]){
  bevel(m,x,h,z+.36,w+.16,.15,.84,T.woodLight,M.wood,.027);
  for(const s of [-1,1]){
   m.box(x+s*1.30,h-.12,z+.37,.15,.10,.61,T.wood,M.wood);
   m.ellipsoid(x+s*1.49,h,z+.797,.027,.027,.015,tone(T.woodLight,.72),M.wood,-1,0,8,5);
  }
 }
 // Natural assortment of undecorated pots and baskets, not palace treasures.
 jar(m,x-.98,.41,z+.45,.81,T.clay);jar(m,x-.04,.41,z+.48,.81,T.buff);basket(m,x+.98,.40,z+.42,.85);
 basket(m,x-.95,1.56,z+.42,.95,tone(T.fibre,.87));jar(m,x+.10,1.56,z+.45,.89,T.darkClay);jar(m,x+1.02,1.56,z+.43,.61,T.buff);
 basket(m,x-.93,2.75,z+.42,.67);jar(m,x-.14,2.75,z+.45,.71,T.clay);basket(m,x+.82,2.75,z+.42,.80);
 plainBowl(m,x-.98,3.95,z+.39,.67,T.buff);plainBowl(m,x+.04,3.95,z+.43,.60,T.darkClay);jar(m,x+.94,3.95,z+.45,.46,T.clay)
}
function slab(m,x,y,z,w,d,c){
 const b=.016,h=.044,pts=(r,Y)=>[[x-w/2+r,Y,z-d/2+r],[x-w/2+r,Y,z+d/2-r],[x+w/2-r,Y,z+d/2-r],[x+w/2-r,Y,z-d/2+r]];
 const a=pts(b,y),base=pts(0,y-h);m.quad(...a,c,M.floor);
 for(let i=0;i<4;i++){let j=(i+1)%4;m.quad(a[i],base[i],base[j],a[j],tone(c,.82),M.floor)}
}
function room(m){
 // Slightly imperfect slab joints and shallow worn edges.
 m.box(0,-.20,1,17,.36,25,rgb('625549'),M.floor);
 for(let j=-9;j<=11;j++)for(let i=-5;i<=5;i++){
  let x=i*1.26+(j%2)*.63,z=j*1.15;slab(m,x,.004+rand()*.006,z,1.242,1.132,tone(T.stone,.73+rand()*.23))
 }
 const H=5.75,Z=-7.2;
 // Back wall with a working passage into a brighter adjoining corridor.
 m.box(-5.52,H/2,Z,2.42,H,.54,T.wall,M.plaster);
 m.box(-.06,H/2,Z,2.98,H,.54,T.wall,M.plaster);
 m.box(4.11,H/2,Z,5.34,H,.54,T.wall,M.plaster);
 // arch gap centred left of the still life.
 const aX=-3.04,r=1.27,spring=2.87;
 for(const sg of [-1,1]){
  const xx=aX+sg*(r+.15);
  bevel(m,xx,spring/2,Z+.25,.30,spring,.50,T.stone,M.plaster,.035);
  bevel(m,xx,.13,Z+.31,.40,.26,.61,T.stone,M.plaster,.03);
  m.box(xx,2.75,Z+.52,.41,.13,.26,C.gold,M.bronze);
 }
 archOpening(m,aX,Z+.29,r,spring,.57,T.stone);
 m.box(aX,5.66,Z,3.14,.22,.54,T.wall,M.plaster);
 // Behind the opening, real steps, further masonry and a warmer pool of light.
 m.box(aX,-.03,-10.5,3.35,.13,6.6,T.stone,M.floor);
 for(const s of [-1,1])m.box(aX+s*1.55,2.58,-10.45,.31,5.16,6.4,tone(T.wall,.82),M.plaster);
 m.box(aX,2.60,-13.4,3.4,5.2,.35,C.blue,M.blue);
 m.box(aX,3.15,-13.15,2.62,.11,.13,C.gold,M.bronze);
 oilLamp(m,aX-1.0,1.12,-10.9,.71);
 // Back-wall glazed lower dado, plaster ledges, and framed storage alcove.
 for(const [x,w] of [[-5.45,2.7],[-.19,2.82],[4.06,5.27]]){
  m.box(x,.69,Z+.32,w,1.38,.15,T.blue,M.blue);
  m.box(x,1.44,Z+.41,w,.11,.19,C.gold,M.bronze);
  m.box(x,.11,Z+.43,w,.2,.22,T.stone,M.plaster)
 }
 shelf(m,4.23,Z+.54);
 // Panel of understated glazed ornament beside the arch.
 bevel(m,-.44,3.02,Z+.36,1.52,1.79,.16,T.blue,M.blue,.027);
 for(const s of [-1,1]){m.box(-.44+s*.68,3.02,Z+.47,.052,1.60,.055,C.gold,M.gold);m.box(-.44,3.02+s*.77,Z+.47,1.33,.052,.055,C.gold,M.gold)}
 for(let i=0;i<3;i++)rosette(m,-.44,2.61+i*.40,Z+.50,.12,C.gold,M.gold,'wall',8);
 // Raised plaster architrave and glazed-brick cap follow the rear wall.
 for(const [xx,ww] of [[-5.46,2.52],[-.08,2.85],[4.05,5.30]]){
  bevel(m,xx,5.34,Z+.34,ww,.19,.18,T.stone,M.plaster,.026);
  m.box(xx,5.19,Z+.42,ww,.067,.075,T.blue,M.blue);
 }
 // Side walls, with an actual large recessed high opening, not a painted-on
 // window. The directional light can pass through it to the tabletop.
 m.box(-6.58,H/2,1.9,.53,H,18.2,T.wall,M.plaster);
 m.box(-6.26,.68,1.9,.15,1.36,18.2,T.blue,M.blue);
 m.box(-6.18,1.43,1.9,.18,.11,18.2,C.gold,M.bronze);
 // Right side: opening between z=2.80 and z=8.85, y=2.25 and y=5.70.
 m.box(6.58,H/2,-2.23,.53,H,10.0,T.wall,M.plaster);
 m.box(6.58,H/2,10.12,.53,H,2.54,T.wall,M.plaster);
 m.box(6.58,1.1,5.82,.53,2.20,6.08,T.wall,M.plaster);
 m.box(6.58,5.72,5.82,.53,.23,6.08,T.wall,M.plaster);
 m.box(6.30,2.21,5.82,.94,.23,6.20,T.stone,M.plaster);
 for(const z of [2.79,8.86])bevel(m,6.34,4.02,z,.90,3.52,.24,T.stone,M.plaster,.04);
 // Heavy wooden shutters and lintel; slats create believable light and shadow.
 bevel(m,6.34,5.47,5.82,.67,.31,6.22,T.wood,M.wood,.043);
 for(const z of [3.06,4.12,8.53])bevel(m,6.35,3.89,z,.17,3.17,.115,T.wood,M.wood,.025);
 m.box(6.37,4.64,3.54,.14,.092,1.11,T.wood,M.wood);m.box(6.37,3.04,3.54,.14,.092,1.11,T.wood,M.wood);
 m.box(6.24,.68,1.9,.13,1.36,18.2,T.blue,M.blue);m.box(6.16,1.43,1.9,.16,.11,18.2,C.gold,M.bronze);
 // Rugged side-wall pilasters with timber beam joints, not royal columns.
 for(const s of [-1,1])for(const z of [-5.93,-1.55,9.30]){
  bevel(m,s*6.10,2.82,z,.46,5.60,.65,T.stone,M.plaster,.05);
  bevel(m,s*6.10,.14,z,.76,.28,.87,T.stone,M.plaster,.04);
  bevel(m,s*6.07,5.43,z,.75,.24,.91,T.stone,M.plaster,.04)
 }
 // Floor-level storage: extra ceramics and simple fibre baskets.
 jar(m,5.28,0,-4.45,1.26,T.darkClay);basket(m,4.99,0,-3.11,1.17);jar(m,-5.12,0,-4.60,1.05,T.buff);
 basket(m,-4.89,0,-3.15,1.05,T.fibre);
 oilLamp(m,4.62,1.54,-5.52,.66);
 // The ceiling is intentionally excluded from the entrance-light shadow pass.
 m.banquetShadowCount=m.v.length/11;
 m.box(0,5.91,1.0,13.55,.27,18.5,tone(T.wood,.68),M.wood);
 for(let j=0;j<7;j++)bevel(m,0,5.62,-6.3+j*2.75,13.30,.33,.34,T.wood,M.wood,.035)
}
export function buildRoyalProvisions(m){
 seed=39081;resetPalaceProps(3643);table(m);room(m);
}
