/* Original real-time Babylon interpretation. Inspired by the double Ishtar
   Gate and Processional Way, with sculpted glazed-brick profiles. */
const PI=Math.PI,TAU=2*PI;
const rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const C={blue:rgb('214575'),navy:rgb('142f53'),cobalt:rgb('264d7d'),ochre:rgb('ce9e50'),ivory:rgb('ddc79b'),darkGold:rgb('a77839'),ink:rgb('4c392a'),clay:rgb('977651'),mud:rgb('ae8c65'),stone:rgb('c1a78a'),sand:rgb('9d805e'),wood:rgb('594331'),green:rgb('526440')};
const M={blue:21,glaze:22,plaster:24,paving:25,wood:26,leaf:27,relief:28,fire:8};
let seed=9216;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const tone=(c,t)=>c.map(v=>Math.min(1,v*t)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));const sm=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const unit=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
function bevel(m,x,y,z,w,h,d,c,mat,b=.035){
 b=Math.min(b,w*.19,h*.35,d*.19);
 const ring=(r,Y)=>[[-w/2+r,-d/2+b],[-w/2+b,-d/2+r],[w/2-b,-d/2+r],[w/2-r,-d/2+b],[w/2-r,d/2-b],[w/2-b,d/2-r],[-w/2+b,d/2-r],[-w/2+r,d/2-b]].map(([X,Z])=>[x+X,y+Y,z+Z]);
 const rings=[ring(b*.85,-h/2),ring(0,-h/2+b),ring(0,h/2-b),ring(b*.85,h/2)];
 for(let j=0;j<3;j++)for(let i=0;i<8;i++){let k=(i+1)%8;m.quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],c,mat)}
 for(let i=1;i<7;i++){m.tri(rings[0][0],rings[0][i],rings[0][i+1],c,mat);m.tri(rings[3][0],rings[3][i+1],rings[3][i],c,mat)}
}
function plane(cx,cy,cz,dir=0){ // local x, y, protrusion into the viewer
 if(dir===0)return (x,y,h)=>[cx+x,cy+y,cz+h];
 if(dir===1)return (x,y,h)=>[cx+h,cy+y,cz-x];
 return (x,y,h)=>[cx-h,cy+y,cz+x];
}
function rosette(m,cx,cy,cz,r,dir=0){
 const p=plane(cx,cy,cz,dir);
 for(let i=0;i<8;i++){let t=i*TAU/8;
  const v=(l,a,h)=>p(l*Math.cos(t+a),l*Math.sin(t+a),h);
  const a=v(.12*r,0,.013),b=v(.56*r,-.26,.036),u=v(.98*r,0,.017),d=v(.56*r,.26,.036),mid=v(.55*r,0,.062*r+.026);
  const c=i%2?C.ivory:C.ochre;
  m.tri(a,b,mid,c,M.glaze);m.tri(b,u,mid,c,M.glaze);m.tri(u,d,mid,c,M.glaze);m.tri(d,a,mid,c,M.glaze);
 }
 const r0=.18*r;for(let i=0;i<12;i++){let a=i*TAU/12,b=(i+1)*TAU/12;m.tri(p(0,0,.062),p(r0*Math.cos(a),r0*Math.sin(a),.026),p(r0*Math.cos(b),r0*Math.sin(b),.026),C.darkGold,M.glaze)}
}
function smoothPoly(p,steps=3){
 let out=[];for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],d=p[(i+2)%p.length];
 for(let k=0;k<steps;k++){let t=k/steps,t2=t*t,t3=t2*t;out.push([0,1].map(j=>.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(-a[j]+3*b[j]-3*c[j]+d[j])*t3)))}}return out;
}
function distancePoly(x,y,poly){
 let inside=false,d=1e3;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  let dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1),ex=x-a[0]-t*dx,ey=y-a[1]-t*dy;d=Math.min(d,ex*ex+ey*ey)
 }return (inside?1:-1)*Math.sqrt(d);
}
function lineDist(x,y,pts){
 let d=1e5;for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);d=Math.min(d,(x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2)}return Math.sqrt(d)
}
function spot(x,y,a,b,rx,ry){return Math.exp(-(((x-a)/rx)**2)-((y-b)/ry)**2)}
// Original profile drawings, sculpted into a continuous shallow relief rather
// than built from disconnected spheres. Individual glaze tones are baked per vertex.
const lionParts=[
 {p:[[-.8,.04],[-1.02,.16],[-1.17,.37],[-1.13,.50],[-1.02,.52],[-.99,.43],[-1.09,.42],[-1.03,.28],[-.78,.20],[-.70,.13]],h:.086,c:C.ochre},
 {p:[[-.74,.10],[-.61,-.20],[-.60,-.31],[-.91,-.50],[-.87,-.55],[-.73,-.55],[-.32,-.32],[-.30,-.22],[-.41,.06]],h:.101,c:C.darkGold},
 {p:[[.28,.05],[.33,-.23],[.49,-.51],[.66,-.54],[.72,-.48],[.59,-.43],[.52,-.18],[.57,.12]],h:.105,c:C.darkGold},
 {p:[[-.75,.18],[-.46,.30],[-.03,.27],[.32,.28],[.52,.39],[.65,.36],[.72,.22],[.63,-.03],[.41,-.16],[.13,-.18],[-.27,-.13],[-.54,-.20],[-.76,-.07]],h:.172,c:C.ochre},
 {p:[[-.63,.13],[-.69,-.05],[-.50,-.28],[-.45,-.41],[-.30,-.51],[-.12,-.51],[-.10,-.47],[-.27,-.40],[-.34,-.25],[-.24,-.05],[-.42,.11]],h:.145,c:C.ochre},
 {p:[[.32,.13],[.38,-.10],[.23,-.29],[.13,-.47],[.20,-.54],[.36,-.54],[.39,-.47],[.31,-.45],[.44,-.28],[.60,-.11],[.54,.17]],h:.153,c:C.ochre},
 {p:[[.39,.34],[.54,.48],[.67,.47],[.79,.38],[.80,.20],[.73,.07],[.57,-.04],[.43,.03],[.34,.20]],h:.185,c:C.darkGold},
 {p:[[.65,.37],[.77,.46],[.86,.47],[.89,.40],[1.03,.37],[1.14,.30],[1.13,.22],[1.04,.18],[.98,.15],[.81,.17],[.70,.25]],h:.192,c:C.ochre},
 {p:[[.72,.42],[.69,.52],[.75,.56],[.82,.49],[.82,.43]],h:.13,c:C.ochre}
];
const bullParts=[
 {p:[[-.81,.21],[-.98,.20],[-1.02,-.01],[-1.07,-.26],[-1.15,-.31],[-1.10,-.37],[-1.00,-.34],[-.94,-.09],[-.90,.11],[-.75,.14]],h:.085,c:C.ivory},
 {p:[[-.66,-.07],[-.62,-.27],[-.82,-.49],[-.64,-.52],[-.37,-.30],[-.30,-.07]],h:.09,c:rgb('b59768')},
 {p:[[.38,.02],[.42,-.30],[.55,-.52],[.71,-.52],[.60,-.30],[.60,.03]],h:.09,c:rgb('b59768')},
 {p:[[-.83,.21],[-.62,.31],[-.13,.28],[.22,.37],[.54,.34],[.74,.21],[.72,.01],[.56,-.15],[.23,-.17],[-.19,-.21],[-.61,-.16],[-.82,-.01]],h:.185,c:C.ivory},
 {p:[[-.66,.02],[-.50,-.21],[-.45,-.36],[-.26,-.51],[-.09,-.51],[-.10,-.46],[-.27,-.35],[-.29,-.17],[-.21,.01]],h:.15,c:C.ivory},
 {p:[[.37,.05],[.34,-.18],[.18,-.36],[.11,-.52],[.30,-.53],[.34,-.42],[.48,-.28],[.56,.07]],h:.15,c:C.ivory},
 {p:[[.53,.32],[.77,.39],[.89,.31],[.94,.18],[1.13,.13],[1.17,.03],[1.12,-.04],[.94,-.04],[.73,.04],[.58,.14]],h:.183,c:C.ivory},
 {p:[[.75,.34],[.73,.49],[.63,.58],[.52,.57],[.67,.50],[.67,.35]],h:.12,c:C.ochre},
 {p:[[.83,.28],[.95,.43],[1.12,.47],[1.15,.43],[1.02,.37],[.94,.24]],h:.13,c:C.darkGold},
 {p:[[.70,.15],[.84,.08],[.80,-.10],[.67,-.17],[.61,-.07]],h:.143,c:C.ivory}
];
const dragonParts=[
 {p:[[-.69,.09],[-.90,.20],[-1.03,.38],[-1.18,.42],[-1.21,.36],[-1.10,.31],[-.99,.15],[-.75,-.06]],h:.09,c:C.ochre},
 {p:[[-.61,-.07],[-.61,-.24],[-.79,-.41],[-.94,-.46],[-.92,-.51],[-.72,-.49],[-.43,-.24],[-.32,-.08]],h:.095,c:C.ochre},
 {p:[[.23,.03],[.31,-.23],[.49,-.47],[.67,-.48],[.55,-.28],[.53,.08]],h:.11,c:C.darkGold},
 {p:[[-.77,.12],[-.53,.24],[-.15,.23],[.19,.19],[.38,.22],[.42,.44],[.54,.58],[.67,.51],[.66,.30],[.54,.04],[.40,-.13],[.10,-.18],[-.30,-.16],[-.60,-.15]],h:.171,c:C.ochre},
 {p:[[-.57,.02],[-.45,-.19],[-.45,-.30],[-.32,-.40],[-.47,-.47],[-.29,-.49],[-.14,-.47],[-.22,-.36],[-.26,-.18],[-.21,.01]],h:.15,c:C.ochre},
 {p:[[.30,.11],[.42,-.08],[.31,-.28],[.23,-.42],[.11,-.45],[.16,-.51],[.34,-.51],[.44,-.33],[.56,-.13],[.52,.11]],h:.16,c:C.ochre},
 {p:[[.49,.45],[.51,.58],[.68,.64],[.82,.58],[.90,.51],[1.09,.49],[1.16,.43],[1.07,.36],[.93,.35],[.79,.39],[.62,.35]],h:.172,c:C.ochre},
 {p:[[.65,.59],[.59,.76],[.66,.78],[.76,.63]],h:.115,c:C.ivory},
 {p:[[.50,.55],[.37,.65],[.31,.62],[.40,.49]],h:.11,c:C.darkGold},
 {p:[[.86,.39],[1.05,.35],[1.16,.28],[1.13,.25],[1.02,.31],[.82,.33]],h:.11,c:C.ivory}
];
const motifs=new Map();
function sculpture(kind,low=false){
 const key=kind+(low?'-low':'');if(motifs.has(key))return motifs.get(key);
 const isLion=kind==='lion',isBull=kind==='bull',parts=(isLion?lionParts:isBull?bullParts:dragonParts).map(v=>({...v,p:smoothPoly(v.p,4)}));
 const marks=isLion?[[[-.23,.17],[-.02,.08],[.15,.03]],[[.30,.12],[.20,-.01],[.10,-.07]],[[.60,.37],[.54,.29],[.59,.16]],[[.69,.32],[.62,.23],[.68,.12]],[[.77,.30],[.71,.22],[.73,.15]],[[1.01,.23],[1.11,.23]]]:isBull?[[[-.54,.14],[-.41,.03],[-.32,-.02]],[[.32,.22],[.23,.05],[.24,-.07]],[[.69,.23],[.74,.12],[.89,.08]],[[1.02,.025],[1.14,.025]]]:[[[.48,.46],[.58,.37],[.60,.24]],[[.37,.14],[.48,.12],[.43,.02]],[[.84,.44],[1.07,.43]]];
 const eye=isLion?[.88,.34]:isBull?[.85,.265]:[.77,.55];
 function field(x,y){
  let distance=-100,h=0,clr=C.ochre;
  for(const part of parts){let d=distancePoly(x,y,part.p);distance=Math.max(distance,d);let height=part.h*sm(d,-.013,.042)*(.57+.43*sm(d,.018,.18));if(height>h){h=height;clr=part.c}}
  if(!h)return [0,C.blue,distance];
  let incision=0;for(const mark of marks){let w=lineDist(x,y,mark);incision=Math.max(incision,Math.exp(-((w/.016)**2)))}
  const darkEye=spot(x,y,eye[0],eye[1],.023,.021),eyeRim=spot(x,y,eye[0],eye[1],.052,.035);
  const nostril=spot(x,y,isLion?1.105:isBull?1.105:1.10,isLion?.265:isBull?.075:.46,.025,.018);
  // Pattern of curls and scales is sculpted into the ceramic, not painted on top.
  let detail=0;if(isLion&&x>.37&&x<.79&&y>-.015&&y<.46){detail=(.5+.5*Math.sin(x*89+Math.sin(y*34)*2))*(.5+.5*Math.cos(y*53))*.011}
  if(!isLion&&!isBull&&x>-.75&&x<.61&&y>-.13&&y<.25){detail=Math.sin(y*93)*Math.sin(x*58+y*20)*.006}
  let musculature=(spot(x,y,-.47,.04,.27,.21)+spot(x,y,.33,.10,.22,.24))*.019;
  let height=h-incision*.021*sm(h,.035,.10)+detail*sm(h,.07,.12)+eyeRim*.021-darkEye*.009+musculature*sm(h,.035,.13);
  clr=mix(clr,C.ink,clamp(.55*incision+.96*darkEye+.83*nostril,0,.96)*sm(h,.015,.08));
  if(isBull&&y<-.465)clr=mix(clr,C.ink,.55);
  if(h<.024)clr=mix(C.blue,clr,sm(h,.001,.023));
  return [Math.max(0,height),clr,distance]
 }
 const nx=low?31:isLion?60:47,ny=low?20:isLion?36:30,x0=-1.28,x1=1.24,y0=-.60,y1=.83,grid=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let x=x0+(x1-x0)*i/nx,y=y0+(y1-y0)*j/ny;const [h,c,d]=field(x,y),eps=.010;
  let hx=field(x+eps,y)[0]-field(x-eps,y)[0],hy=field(x,y+eps)[0]-field(x,y-eps)[0];grid.push({x,y,h,c,d,n:unit([-hx/(2*eps),-hy/(2*eps),1])})
 }
 let tris=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let a=grid[j*(nx+1)+i],b=grid[j*(nx+1)+i+1],c=grid[(j+1)*(nx+1)+i+1],d=grid[(j+1)*(nx+1)+i];
  if(Math.max(a.h,b.h,c.h)>0)tris.push([a,b,c]);if(Math.max(a.h,c.h,d.h)>0)tris.push([a,c,d])}
 motifs.set(key,tris);return tris;
}
function animal(m,kind,x,y,z,scale=1,dir=0,mirror=false,low=false){
 const p=plane(x,y,z,dir),flip=mirror?-1:1;
 for(const tri of sculpture(kind,low)){
  const vs=mirror?[tri[0],tri[2],tri[1]]:tri;
  for(const q of vs){let n=q.n.slice();n[0]*=flip;let nn=dir===0?n:dir===1?[n[2],n[1],-n[0]]:[-n[2],n[1],n[0]];
   m.v.push(...p(q.x*scale*flip,q.y*scale,.007+q.h*scale*1.12),...nn,...q.c,M.relief,dir===0?-2:dir===1?-3:-4)}
 }
}
function bands(m,x,z,w,y,rosettes=true){
 m.box(x,y,z,w,.22,.07,C.navy,M.blue);
 for(const s of [-1,1])m.box(x,y+s*.155,z+.045,w,.065,.065,C.ochre,M.glaze);
 if(rosettes){const n=Math.floor(w/.41);for(let i=0;i<n;i++)rosette(m,x-w/2+(i+.5)*w/n,y,z+.048,.112)}
}
function cornice(m,x,z,w,d,y){
 for(const [yy,W,D,h,c,mat] of [[-.22,w+.16,d+.18,.14,C.navy,M.blue],[-.09,w+.29,d+.29,.12,C.ochre,M.glaze],[.045,w+.37,d+.37,.15,C.blue,M.blue],[.18,w+.19,d+.19,.14,C.ivory,M.glaze]])bevel(m,x,y+yy,z,W,h,D,c,mat,.03);
}
function battlement(m,x,z,w,d,y){
 const ww=w+.23,dd=d+.24,sz=Math.min(.92,w/4.5);
 const top=(X,Z)=>{bevel(m,X,y+.30,Z,sz,.57,sz,C.blue,M.blue,.036);bevel(m,X,y+.64,Z,sz*.76,.22,sz*.76,C.cobalt,M.blue,.025);bevel(m,X,y+.78,Z,sz*.78,.075,sz*.78,C.ochre,M.glaze,.020)};
 const nx=Math.round((ww-.6)/1.19),nz=Math.round((dd-.6)/1.19);
 for(let k=0;k<=nx;k++){let X=x-(ww-.56)/2+(ww-.56)*k/nx;top(X,z-dd/2+.34);top(X,z+dd/2-.34)}
 for(let k=1;k<nz;k++){let Z=z-(dd-.56)/2+(dd-.56)*k/nz;top(x-ww/2+.34,Z);top(x+ww/2-.34,Z)}
}
function verticalFrame(m,x,z,y0,y1){
 m.box(x,(y0+y1)/2,z,.225,y1-y0,.13,C.navy,M.blue);
 for(const t of [-1,1])m.box(x+t*.105,(y0+y1)/2,z+.068,.038,y1-y0,.057,C.ochre,M.glaze);
 const n=Math.floor((y1-y0)/.35);for(let i=0;i<n;i++){let yy=y0+(i+.5)*(y1-y0)/n;rosette(m,x,yy,z+.095,.067)}
}
function tower(m,x,z,w,d,H,detail=true){
 bevel(m,x,.31,z,w+.46,.62,d+.49,C.clay,M.plaster,.048);
 bevel(m,x,.66,z,w+.22,.19,d+.26,C.ivory,M.glaze,.028);
 bevel(m,x,(.75+H)/2,z,w,H-.75,d,C.blue,M.blue,.055);
 const front=z+d/2+.021,lo=1.0,hi=H-.8;
 // Recessed edge pilasters and a prominent glazed parapet.
 for(const s of [-1,1]){let X=x+s*(w/2-.30);bevel(m,X,(lo+hi)/2,front+.06,.47,hi-lo,.21,C.cobalt,M.blue,.035);verticalFrame(m,X,front+.19,lo,hi)}
 bands(m,x,front+.002,w-.30,hi-.15,true);bands(m,x,front+.003,w-.30,lo+.12,false);
 const rows=detail?5:4,columns=detail?2:2,sc=detail?.88:.86;
 for(let row=0;row<rows;row++){
  let yy=1.95+(H-4.15)*row/(rows-1);
  for(let j=0;j<columns;j++){let xx=x+(j-(columns-1)/2)*(w-.95)/columns;animal(m,row%2===0?'bull':'dragon',xx,yy,front+.006,sc,0,x>0,!detail)}
 }
 cornice(m,x,z,w,d,H+.06);battlement(m,x,z,w,d,H+.16);
 // A few reliefs continue along the exposed outer return, in real depth.
 if(detail){let dir=x>0?1:2,side=x+(x>0?1:-1)*w/2;
  for(let row=0;row<4;row++)for(let k=0;k<2;k++)animal(m,row%2?'dragon':'bull',side,2.4+row*2.30,z+(k-.5)*2.37,.88,dir,row%2===0)
 }
}
function archRing(m,x,y,z,r,thick,depth,n=68){
 for(let j=0;j<n;j++){
  let a=j/n*PI,b=(j+1)/n*PI;const p=(rad,t,Z)=>[x+rad*Math.cos(t),y+rad*Math.sin(t),Z];
  const q=[p(r,a,z),p(r,b,z),p(r+thick,b,z),p(r+thick,a,z)];
  m.quad(q[0],q[3],q[2],q[1],C.blue,M.blue);
  m.quad(q[0],q[1],p(r,b,z-depth),p(r,a,z-depth),tone(C.blue,.90),M.blue);
 }
}
function doorway(m,z,d,r,spring,H,outer){
 const front=z+d/2+.024,back=z-d/2-.024,span=r+.64;
 for(const sign of [-1,1]){
  const x=sign*(r+.39);
  bevel(m,x,spring/2,z,.79,spring,d,C.blue,M.blue,.033);
  bevel(m,sign*r,spring/2,front+.08,.17,spring,.19,C.ochre,M.glaze,.02);
  verticalFrame(m,sign*(span+.12),front+.08,.69,H-.17);
  // Massive timber leaves are held open into the gateway. Modelled planks and bronze hinges.
  if(outer){
   let doorX=sign*(r-.10),doorZ=z-.25;
   for(let k=0;k<7;k++)m.box(doorX,3.04,doorZ+(k-3)*.335,.23,5.45,.326,tone(C.wood,.84+rand()*.25),M.wood);
   for(const h of [1.02,2.82,4.64]){m.box(doorX-sign*.15,h,doorZ,.11,.14,2.36,C.darkGold,M.glaze);
    for(let k=0;k<8;k++)m.ellipsoid(doorX-sign*.215,h,doorZ+(k-3.5)*.30,.029,.049,.045,C.ochre,M.glaze,-1,0,8,5)}
  }
 }
 archRing(m,0,spring,front,r,span-r,d+.048);
 archRing(m,0,spring,back,r,span-r,-.06);
 // Solid masonry in the arch shoulders and above. Actual opening extends
 // through both gates; the camera never meets a fake dark panel.
 for(let j=0;j<72;j++){
  let a=j/72*PI,b=(j+1)/72*PI;
  let xa=span*Math.cos(a),xb=span*Math.cos(b),ya=spring+span*Math.sin(a),yb=spring+span*Math.sin(b);
  m.quad([xa,ya,front],[xb,yb,front],[xb,H,front],[xa,H,front],C.blue,M.blue);
  m.quad([xb,yb,back],[xa,ya,back],[xa,H,back],[xb,H,back],C.blue,M.blue)
 }
 m.box(0,H+.16,z,span*2+.17,.31,d,C.blue,M.blue);
 for(const Z of [front+.027,back-.027]){
  for(let j=0;j<84;j++){
   let a=j/84*PI,b=(j+1)/84*PI;
   for(const [r0,c] of [[r+.04,C.ivory],[r+.56,C.ochre]]){
    const p=(R,t)=>[Math.cos(t)*R,spring+Math.sin(t)*R,Z];m.quad(p(r0,a),p(r0+.073,a),p(r0+.073,b),p(r0,b),c,M.glaze)
   }
  }
 }
 for(let j=1;j<18;j++){let a=j*PI/18;rosette(m,(r+.30)*Math.cos(a),spring+(r+.30)*Math.sin(a),front+.045,.101)}
 bands(m,0,front+.021,2*span-.22,H-.27,true);
 cornice(m,0,z,2*span+.20,d,H+.34);battlement(m,0,z,2*span+.22,d,H+.42);
}
function gate(m,z,scale=1,outer=true){
 const w=5.75*scale,d=6.0*scale,H=12.15*scale,r=2.34*scale,spring=5.90*scale,tw=r+.70*scale+w/2,midH=10.35*scale;
 for(const sign of [-1,1]){
  tower(m,sign*tw,z+.96*scale,w,d+.68*scale,H,outer);
  const wx=sign*(tw+w/2+2.4*scale),wh=7.5*scale;
  bevel(m,wx,wh/2,z-.55,4.8*scale,wh,d-.30,C.blue,M.blue,.06);
  cornice(m,wx,z-.55,4.8*scale,d-.30,wh);battlement(m,wx,z-.55,4.8*scale,d-.30,wh+.12);
  const front=z-.55+(d-.30)/2+.027;
  bands(m,wx,front,4.65*scale,wh-.55,true);
  for(let i=0;i<3;i++)animal(m,i%2?'bull':'dragon',wx,1.8+i*2.0*scale,front,1.07*scale,0,sign>0,!outer)
 }
 doorway(m,z,d,r,spring,midH,outer);
}
function pavingSlab(m,x,y,z,w,d,c){
 const b=.017,h=.046,pts=(r,Y)=>[[x-w/2+r,Y,z-d/2+r],[x-w/2+r,Y,z+d/2-r],[x+w/2-r,Y,z+d/2-r],[x+w/2-r,Y,z-d/2+r]];
 const a=pts(b,y),base=pts(0,y-h);
 m.quad(...a,c,M.paving);
 for(let i=0;i<4;i++){let j=(i+1)%4;m.quad(a[i],base[i],base[j],a[j],tone(c,.83),M.paving)}
}
function road(m){
 // A limestone processional avenue with worn brick side courses and shoulders.
 m.box(0,-.27,1,118,.47,133,C.sand,M.plaster);
 for(let j=-31;j<38;j++)for(let i=-6;i<=6;i++){
  let x=i*1.38+(j%2)*.69,z=j*1.12;
  if(Math.abs(x)>8.65)continue;
  let c=Math.abs(x)<4.35?tone(C.stone,.66+rand()*.24):tone(C.clay,.72+rand()*.26);
  pavingSlab(m,x,-.003+rand()*.009,z,1.36,1.10,c)
 }
 for(const s of [-1,1])for(let j=-29;j<37;j++){
  let z=j*1.12;bevel(m,s*4.68,.04,z,.47,.16,1.102,tone(C.darkGold,.65+rand()*.19),M.paving,.025);
  bevel(m,s*8.63,.10,z,.65,.2,1.10,tone(C.stone,.79+rand()*.16),M.paving,.023)
 }
}
function processionalWalls(m){
 for(const sign of [-1,1]){
  const X=sign*9.7,inner=X-sign*.63,dir=sign<0?1:2;
  // Taller, recessed earthen ramparts with a richly glazed lower facade.
  bevel(m,X,3.1,15,1.28,6.2,27.0,C.mud,M.plaster,.056);
  bevel(m,X-sign*.10,1.85,15,1.31,3.7,27,C.blue,M.blue,.048);
  for(const [y,h,clr,mat] of [[.27,.24,C.stone,M.paving],[.52,.08,C.ochre,M.glaze],[2.92,.095,C.ochre,M.glaze],[3.29,.095,C.ivory,M.glaze],[3.54,.14,C.navy,M.blue]]){
   m.box(inner-sign*.045,y,15,.11,h,27,clr,mat)
  }
  for(let j=0;j<60;j++)rosette(m,inner-sign*.11,3.11,1.90+j*.44,.135,dir);
  for(let j=0;j<9;j++){
   let Z=4.4+j*2.82;animal(m,'lion',inner-sign*.087,1.77,Z,1.10,dir,sign>0);
   if(j%3===0){let pz=Z-1.55;
    bevel(m,inner-sign*.14,4.68,pz,.46,2.93,.72,C.mud,M.plaster,.055);
    bevel(m,inner-sign*.16,3.50,pz,.55,.27,.88,C.stone,M.plaster,.04);
    bevel(m,inner-sign*.14,5.97,pz,.65,.30,.86,C.clay,M.plaster,.04);
    bevel(m,inner-sign*.22,6.19,pz,.75,.13,.96,C.ochre,M.glaze,.03);
    for(const h of [4.07,5.48])m.box(inner-sign*.395,h,pz,.06,.065,.66,C.clay,M.plaster);}
  }
  // Raised shadow lines beneath the parapet and string courses meet the lions.
  bevel(m,X,6.30,15,1.51,.21,27.1,C.clay,M.plaster,.043);
  bevel(m,inner-sign*.018,6.09,15,.18,.12,27.0,C.navy,M.blue,.02);
  bevel(m,inner-sign*.08,5.85,15,.16,.085,27.0,C.stone,M.plaster,.02);
  bevel(m,inner-sign*.055,3.66,15,.18,.17,27.0,C.stone,M.plaster,.025);
  for(let j=0;j<21;j++){let Z=2.25+j*1.28;bevel(m,X,6.65,Z,1.18,.58,.77,C.mud,M.plaster,.043);bevel(m,X,6.97,Z,.94,.18,.60,C.stone,M.plaster,.022)}
 }
}
function palm(m,x,z,h){
 // Bent date-palm trunk with alternating retained leaf-base scars.
 let shift=.25+rand()*.62,sgn=rand()>.5?1:-1;
 const p=t=>[x+sgn*shift*t*t,h*t,z+.23*t*t];
 for(let i=0;i<24;i++){
  let a=p(i/24),b=p((i+1)/24),r=.19-.058*i/24;
  m.taperBetween(a,b,r,r-.002,tone(C.wood,.94+rand()*.22),M.wood,-1,9);
  if(i>1)for(let k=0;k<4;k++){let ang=(k+.5*(i%2))*TAU/4,yy=a[1]+.018,xx=a[0]+Math.cos(ang)*r,zz=a[2]+Math.sin(ang)*r;
   m.ellipsoid(xx,yy,zz,.052,.071,.052,tone(C.wood,1.04+rand()*.27),M.wood,-1,0,5,3)}
 }
 const top=p(1),n=15;
 for(let j=0;j<n;j++){
  let a=j*TAU/n+rand()*.21,l=2.3+rand()*1.15,up=.65+rand()*.65,down=.78+rand()*.62;
  const dir=[Math.cos(a),0,Math.sin(a)],side=[-dir[2],0,dir[0]];
  const pos=t=>[top[0]+dir[0]*l*t,top[1]+up*Math.sin(t*PI)-down*t*t,top[2]+dir[2]*l*t];
  for(let k=0;k<23;k++){
   let t=k/23,T=(k+1)/23,b=pos(t),e=pos(T);const r=.028*(1-t)+.005;
   m.quad([b[0]-side[0]*r,b[1],b[2]-side[2]*r],[e[0]-side[0]*r,e[1],e[2]-side[2]*r],[e[0]+side[0]*r,e[1],e[2]+side[2]*r],[b[0]+side[0]*r,b[1],b[2]+side[2]*r],tone(C.green,1.12),M.leaf);
   let width=(.35+.085*rand())*Math.pow(Math.sin((t+.03)*PI),.7);
   for(const s of [-1,1]){
    let tip=[b[0]+side[0]*s*width+dir[0]*.26,b[1]-.13-.14*t,b[2]+side[2]*s*width+dir[2]*.26];
    let mid=[(b[0]+tip[0])*.5,(b[1]+tip[1])*.5+.025,(b[2]+tip[2])*.5];
    let end=[e[0]+side[0]*s*.025,e[1],e[2]+side[2]*s*.025],c=tone(C.green,.82+rand()*.40);
    m.tri(b,mid,tip,c,M.leaf);m.tri(b,tip,end,tone(c,.93),M.leaf)
   }
  }
 }
 for(let k=0;k<4;k++){let a=k*TAU/4;for(let i=0;i<6;i++){let ang=i*2.4;m.ellipsoid(top[0]+.24*Math.cos(a)+.08*Math.cos(ang),top[1]-.21-i*.065,top[2]+.24*Math.sin(a)+.08*Math.sin(ang),.045,.077,.046,rgb('a47b45'),M.leaf,-1,0,9,5)}}
}
function city(m){
 // Layered terraces behind the gate rather than isolated generic boxes.
 for(let i=0;i<61;i++){
  let x=(rand()*2-1)*39,z=-24-rand()*38;if(Math.abs(x)<4.0)continue;
  let w=2.4+rand()*5.1,d=2.5+rand()*4.8,h=2.1+rand()*5.9,c=tone(C.mud,.79+rand()*.26);
  bevel(m,x,h/2,z,w,h,d,c,M.plaster,.055);
  bevel(m,x,h-.10,z,w+.2,.21,d+.2,tone(C.clay,1.08),M.plaster,.04);
  for(let s of [-1,1])m.box(x+s*(w/2-.13),h+.28,z,.25,.56,d,C.clay,M.plaster);
  m.box(x,h+.28,z+d/2-.15,w,.56,.30,C.clay,M.plaster);
  for(let k=0;k<Math.floor(w/.92);k++){let xx=x-w/2+.48+k*.92;m.box(xx,h*.62,z+d/2+.015,.25,.53,.045,rgb('463b30'),M.wood)}
 }
 // The stepped temple silhouette beyond the walls.
 for(let k=0;k<6;k++){let w=18.5-k*2.65,d=w*.86,h=1.9,y=k*1.84+1.0;bevel(m,-20.5,y,-42,w,h,d,tone(C.mud,.89+k*.013),M.plaster,.06);bevel(m,-20.5,y+.83,-42,w+.15,.19,d+.15,C.stone,M.plaster,.04)}
 bevel(m,-20.5,12.62,-42,3.55,2.1,3.20,C.blue,M.blue,.058);
 // Distant stepped terraces enclose the vista glimpsed through the gates.
 for(const sign of [-1,1]){
  const x=sign*6.4,z=-44;bevel(m,x,2.9,z,6.9,5.8,6.4,tone(C.mud,.85),M.plaster,.05);
  bevel(m,x,5.83,z,7.12,.32,6.63,C.stone,M.plaster,.04);
  for(let j=0;j<6;j++)m.box(x-2.8+j*1.12,3.52,z+3.23,.42,1.12,.09,rgb('554535'),M.wood);
  for(let j=0;j<6;j++)bevel(m,x-2.8+j*1.12,6.27,z+3.12,.64,.52,.78,C.clay,M.plaster,.035);
 }
 for(let k=0;k<4;k++){let w=11.8-k*2.01;bevel(m,1.45,1.4+k*1.55,-57,w,1.62,w*.75,tone(C.mud,.90+k*.02),M.plaster,.04);bevel(m,1.45,2.15+k*1.55,-57,w+.13,.15,w*.75+.13,C.stone,M.plaster,.02)}
 bevel(m,1.45,7.73,-57,3.2,1.65,3.2,C.blue,M.blue,.05);
 for(const [x,z,h] of [[-13.4,5.5,8.5],[13.7,9.0,8.6],[15.3,-9,8.0],[-14.0,-17,7.7],[12.0,-25,7.3],[-11.0,-33,7.6]])palm(m,x,z,h);
}
export function buildBabylonGate(m){
 seed=9216;road(m);gate(m,-1.2,1,true);gate(m,-14.8,1.17,false);processionalWalls(m);city(m);
}

export { animal as glazedAnimal };
