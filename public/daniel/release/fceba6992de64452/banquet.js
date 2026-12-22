/* Original, historically inspired Babylonian palace interior.
   All objects are real geometry: no projected photographs or billboards. */
const TAU=Math.PI*2, PI=Math.PI;
const rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const C={plaster:rgb('8a6d50'),stone:rgb('a9977b'),blue:rgb('24425b'),navy:rgb('17334a'),gold:rgb('c7a268'),bronze:rgb('997344'),silver:rgb('b7b7ad'),wood:rgb('583824'),edge:rgb('805737'),wine:rgb('4e2021'),red:rgb('7b3930'),linen:rgb('b7a17b'),clay:rgb('9d6448'),green:rgb('64763c'),black:rgb('282a28'),flame:rgb('ffc673')};
const M={blue:1,gold:2,silver:3,bronze:4,clay:6,wood:7,fire:8,floor:10,cloth:11,plaster:14,bread:16,fruit:17,liquid:19};
let seed=1024;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const tone=(c,k)=>c.map(v=>Math.min(1,v*k));
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function bevel(m,x,y,z,w,h,d,c,mat,b=.045){
 b=Math.min(b,w*.22,h*.38,d*.22);
 const ring=(r,Y)=>[[-w/2+r,-d/2+b],[-w/2+b,-d/2+r],[w/2-b,-d/2+r],[w/2-r,-d/2+b],[w/2-r,d/2-b],[w/2-b,d/2-r],[-w/2+b,d/2-r],[-w/2+r,d/2-b]].map(([X,Z])=>[x+X,y+Y,z+Z]);
 const rings=[ring(b*.76,-h/2),ring(0,-h/2+b),ring(0,h/2-b),ring(b*.76,h/2)];
 for(let j=0;j<3;j++)for(let i=0;i<8;i++){let k=(i+1)%8;m.quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],c,mat)}
 for(let i=1;i<7;i++){m.tri(rings[0][0],rings[0][i],rings[0][i+1],c,mat);m.tri(rings[3][0],rings[3][i+1],rings[3][i],c,mat)}
}
function tube(m,points,r,col,mat,n=10){
 const rings=points.map((p,i)=>{const d=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)])),a=unit(cross(d,Math.abs(d[2])>.9?[0,1,0]:[0,0,1])),b=cross(d,a);return Array.from({length:n},(_,j)=>{const t=j/n*TAU,nn=a.map((v,k)=>v*Math.cos(t)+b[k]*Math.sin(t)),rr=typeof r==='function'?r(i/(points.length-1)):r;return [p.map((v,k)=>v+rr*nn[k]),nn]})});
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let k=(i+1)%n;const q=[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]];m.tri(q[0][0],q[2][0],q[1][0],col,mat,-1,[q[0][1],q[2][1],q[1][1]]);m.tri(q[0][0],q[3][0],q[2][0],col,mat,-1,[q[0][1],q[3][1],q[2][1]])}
}
function ring(m,x,y,z,r,t,c,mat,n=36){
 m.lathe(x,y,z,[[r-t,-t*.55],[r,t*-1],[r+t,0],[r,t],[r-t,t*.55]],c,mat,-1,n);
}
function rosette(m,x,y,z,r,c,mat,plane='wall',petals=8){
 const p=(a,b,h)=>plane==='wall'?[x+a,y+b,z+h]:[x+a,y+h,z+b];
 for(let i=0;i<petals;i++){const t=i/petals*TAU,pt=(rad,th,h)=>p(Math.cos(th)*rad,Math.sin(th)*rad,h);
  const a=pt(r*.17,t,.006),b=pt(r*.66,t-.26,.018),d=pt(r*.66,t+.26,.018),e=pt(r,t,.004),mid=pt(r*.53,t,.034);
  m.tri(a,b,mid,c,mat);m.tri(b,e,mid,c,mat);m.tri(e,d,mid,c,mat);m.tri(d,a,mid,c,mat)}
 if(plane==='wall')m.ellipsoid(x,y,z+.025,r*.24,r*.24,r*.09,c,mat,-1,0,10,5);
 else m.ellipsoid(x,y+.025,z,r*.24,r*.09,r*.24,c,mat,-1,0,10,5);
}
function engraving(m,x,y,z,r,number,c,mat,sz=.03){
 for(let i=0;i<number;i++){let t=i/number*TAU;const a=[x+Math.cos(t)*r,y,z+Math.sin(t)*r],b=[x+Math.cos(t+.045)*(r+sz*.25),y+sz,z+Math.sin(t+.045)*(r+sz*.25)],d=[x+Math.cos(t-.045)*(r+sz*.25),y+sz,z+Math.sin(t-.045)*(r+sz*.25)],e=[x+Math.cos(t)*r,y+sz*2,z+Math.sin(t)*r];m.tri(a,b,e,c,mat);m.tri(a,e,d,c,mat)}
}
function cup(m,x,y,z,s,c=C.gold,mat=M.gold){
 const profile=[[0,0],[.21,0],[.25,.025],[.25,.048],[.21,.063],[.12,.075],[.095,.12],[.07,.24],[.07,.34],[.095,.38],[.145,.42],[.22,.48],[.275,.56],[.29,.65],[.306,.74],[.318,.755],[.319,.773],[.303,.783],[.289,.768],[.28,.735],[.264,.66],[.247,.58],[.195,.5],[.13,.45],[.05,.435],[0,.435]].map(([r,h])=>[r*s,h*s]);
 m.lathe(x,y,z,profile,c,mat,-1,40);
 ring(m,x,y+.05*s,z,.247*s,.013*s,tone(c,.79),mat);
 ring(m,x,y+.665*s,z,.295*s,.01*s,tone(c,1.29),mat);
 engraving(m,x,y+.60*s,z,.281*s,32,tone(c,1.24),mat,.025*s);
 // Surface slightly below the rolled lip, inside the bowl.
 m.lathe(x,y,z,[[.282*s,.702*s],[0,.702*s]],C.wine,M.liquid,-1,40);
}
function bowl(m,x,y,z,s,c=C.bronze,mat=M.bronze){
 let p=[[0,0],[.28,0],[.32,.025],[.32,.065],[.26,.08],[.32,.11],[.43,.16],[.53,.23],[.61,.33],[.65,.40],[.68,.435],[.68,.456],[.66,.469],[.631,.454],[.62,.42],[.56,.34],[.45,.255],[.30,.185],[.13,.15],[0,.15]];
 m.lathe(x,y,z,p.map(([r,h])=>[r*s,h*s]),c,mat,-1,48);
 ring(m,x,y+.435*s,z,.67*s,.013*s,tone(c,1.22),mat);
 ring(m,x,y+.35*s,z,.622*s,.011*s,tone(c,.83),mat);
 engraving(m,x,y+.28*s,z,.581*s,48,tone(c,1.22),mat,.028*s)
}
function plate(m,x,y,z,s,c=C.silver,mat=M.silver){
 m.lathe(x,y,z,[[0,0],[.27*s,0],[.30*s,.028],[.32*s,.04],[.52*s,.05],[.62*s,.09],[.68*s,.13],[.68*s,.16],[.65*s,.17],[.60*s,.139],[.49*s,.11],[.29*s,.08],[0,.08]],c,mat,-1,44);
 ring(m,x,y+.143,z,.653*s,.01,tone(c,1.2),mat);ring(m,x,y+.119,z,.593*s,.009,tone(c,.72),mat);
}
function ewer(m,x,y,z,s,c=C.bronze,mat=M.bronze){
 const P=[[0,0],[.26,0],[.35,.035],[.35,.072],[.28,.095],[.30,.15],[.40,.23],[.49,.39],[.51,.55],[.49,.70],[.43,.81],[.34,.90],[.25,.99],[.19,1.09],[.17,1.22],[.19,1.31],[.26,1.37],[.28,1.41],[.28,1.44],[.245,1.445],[.215,1.40],[.155,1.30],[.145,1.19],[.17,1.08],[.19,1.01]];
 m.lathe(x,y,z,P.map(([r,h])=>[r*s,h*s]),c,mat,-1,56);
 const band=(hh,r,w,clr)=>ring(m,x,y+hh*s,z,r*s,w*s,clr,mat,48);
 // Incised exterior bands and raised metalwork.
 for(const [hh,r] of [[.085,.32],[.29,.447],[.49,.507],[.70,.49],[.84,.409],[1.28,.186],[1.40,.267]])band(hh,r,.009,tone(c,mat===M.clay?.64:1.27));
 engraving(m,x,y+.49*s,z,.512*s,56,tone(c,mat===M.clay?.62:1.28),mat,.072*s);
 // Swept, flattened handle with broad joints and a separate lip/spout.
 let pts=[];for(let i=0;i<=24;i++){let t=i/24;pts.push([x+s*(.19+.62*Math.sin(PI*t)+.19*t),y+s*(1.28-.79*t),z-.04*s])}
 tube(m,pts,t=>s*(.046+.015*Math.sin(t*PI)),tone(c,.91),mat,16);
 for(const t of [0,1])m.ellipsoid(...pts[t?pts.length-1:0],.10*s,.085*s,.09*s,c,mat,-1,0,18,10);
 // Long formed pouring spout is only on the bronze ewer.
 if(mat!==M.clay){pts=[];for(let i=0;i<=17;i++){let t=i/17;pts.push([x-s*(.39+.48*t),y+s*(.8+.57*t*t),z+.04*s])}
  tube(m,pts,t=>s*(.112-.052*t),c,mat,18);
  const tip=pts.at(-1);m.ellipsoid(tip[0],tip[1]+.015*s,tip[2],.051*s,.039*s,.059*s,C.black,M.liquid,-1,0,16,8);
 }
}
function bread(m,x,y,z,s){
 const col=tone(rgb('b98445'),.89+rand()*.22),ry=.15*s,rx=(.36+rand()*.08)*s,rz=(.25+rand()*.05)*s,rot=rand()*TAU,cs=Math.cos(rot),sn=Math.sin(rot);
 const p=(a,b)=>{let q=1+.046*Math.sin(a*5+2*b)+.034*Math.sin(a*9-b*4);const xx=rx*Math.cos(a)*Math.cos(b)*q,zz=rz*Math.sin(a)*Math.cos(b)*q;return [x+xx*cs-zz*sn,y+ry*Math.max(-.45,Math.sin(b))*q,z+xx*sn+zz*cs]};
 const normal=(a,b)=>{if(b< -1.40)return [0,-1,0];if(b>1.40)return [0,1,0];return unit(cross(sub(p(a,b+.008),p(a,b-.008)),sub(p(a+.008,b),p(a-.008,b))))};
 const n=40,k=20;for(let i=0;i<n;i++)for(let j=0;j<k;j++){let a=i/n*TAU,b=(i+1)/n*TAU,c=j/k*PI-PI/2,d=(j+1)/k*PI-PI/2;const ps=[p(a,c),p(b,c),p(b,d),p(a,d)],ns=[normal(a,c),normal(b,c),normal(b,d),normal(a,d)];m.tri(ps[0],ps[3],ps[2],col,M.bread,-1,[ns[0],ns[3],ns[2]]);m.tri(ps[0],ps[2],ps[1],col,M.bread,-1,[ns[0],ns[2],ns[1]])}
 // Knife scores with raised golden edges; random grains on crust.
 for(let k=-1;k<=1;k++){let pts=[];for(let i=0;i<=10;i++){const t=-.58+i*.116,xx=k*.12*s+t*.07*s,zz=t*rz,yy=ry*Math.sqrt(Math.max(.08,1-xx*xx/(rx*rx)-zz*zz/(rz*rz)));pts.push([x+xx*cs-zz*sn,y+yy*.99,z+xx*sn+zz*cs])}tube(m,pts,.009*s,rgb('754b26'),M.bread,5)}
 for(let i=0;i<24;i++){let a=rand()*TAU,b=.18+rand()*1.33,pt=p(a,b);m.ellipsoid(...pt,.017*s,.008*s,.009*s,rgb('d5ad72'),M.bread,-1,rand(),7,4)}
}
function grapes(m,x,y,z,s,light=false){
 const cols=(light?['859449','879d51','9faa65','6a7c35']:['55334e','624355','463449','72505c','3d314a']).map(rgb);
 for(let k=0;k<3;k++){let n=[14,9,4][k],r=[.33,.24,.13][k]*s;
  for(let i=0;i<n;i++){let a=(i/n*TAU)+k*.9,rad=r*(.65+rand()*.40),ss=(.098+rand()*.05)*s;m.ellipsoid(x+Math.cos(a)*rad,y+k*.136*s+(rand()-.5)*.073*s,z+Math.sin(a)*rad,ss,ss*(.96+rand()*.25),ss,cols[Math.floor(rand()*cols.length)],M.fruit,-1,rand(),16,10)}
 }
 tube(m,[[x,y+.28*s,z],[x+.06*s,y+.42*s,z+.01*s],[x+.15*s,y+.46*s,z+.1*s]],.014*s,rgb('6c6b31'),M.wood,7);
}
function fruit(m,x,y,z,s,kind=0){
 const c=kind===0?rgb('92433d'):kind===1?rgb('60814b'):rgb('855339'), r=(kind===2?.125:.19)*s;
 m.ellipsoid(x,y,z,r,r*(kind===2?1.22:.93),r*.95,c,M.fruit,-1,rand()*.3-.15,24,15);
 if(kind===0){for(let i=0;i<6;i++){const t=i/6*TAU;m.taperBetween([x+Math.cos(t)*r*.18,y+r*.86,z+Math.sin(t)*r*.18],[x+Math.cos(t)*r*.39,y+r*1.22,z+Math.sin(t)*r*.39],r*.12,.008*s,rgb('9b6c42'),M.wood,-1,6)}}
 else m.taperBetween([x,y+r*.94,z],[x+.025*s,y+r*1.26,z+.014*s],.019*s,.008*s,rgb('58462a'),M.wood,-1,8);
}
function runner(m){
 const x0=-4.29,x1=4.29,half=.68,base=1.61;
 const f=(x,z)=>[x,base+.009*Math.sin(z*14+x*4)+.003*Math.sin(x*37),z];
 for(let i=0;i<85;i++)for(let j=0;j<14;j++){let a=x0+(x1-x0)*i/85,b=x0+(x1-x0)*(i+1)/85,u=-half+2*half*j/14,v=-half+2*half*(j+1)/14;
  let c=C.red;if(j===0||j===13)c=C.navy;else if(j===1||j===12)c=C.gold;else if(j===2||j===11)c=rgb('4a2829');
  m.quad(f(a,u),f(a,v),f(b,v),f(b,u),c,M.cloth)}
 for(const s of [-1,1]){for(let i=0;i<22;i++)for(let j=0;j<14;j++){let t=i/22,T=(i+1)/22,u=-half+2*half*j/14,v=-half+2*half*(j+1)/14;const g=(k,z)=>[s*(4.29+.11*Math.sin(k*2.1)+.025*Math.sin(z*18)*k),base-.81*k,z];m.quad(g(t,u),g(T,u),g(T,v),g(t,v),j===0||j===13?C.navy:j===1||j===12||i>19?C.gold:C.red,M.cloth)}
  for(let j=0;j<30;j++){let z=-half+j*2*half/29,x=s*(4.29+.11*Math.sin(2.1)+.025*Math.sin(z*18));m.taperBetween([x,.80,z],[x+s*.018,.69-rand()*.035,z+.013*(rand()-.5)],.009,.005,C.gold,M.cloth,-1,5)}}
 for(let i=-4;i<=4;i++){let x=i*.91;const t=.25; m.quad([x-t,1.632,0],[x,1.632,-t],[x+t,1.632,0],[x,1.632,t],C.navy,M.cloth);rosette(m,x,1.638,0,.16,C.gold,M.cloth,'floor',8)}
}
function leg(m,x,z,h){
 m.lathe(x,0,z,[[0,0],[.20,0],[.23,.04],[.23,.11],[.19,.15],[.16,.2],[.17,.29],[.13,.36],[.105,.46],[.108,h-.48],[.15,h-.36],[.21,h-.31],[.22,h-.26],[.18,h-.23],[.20,h-.18],[.20,h-.10],[0,h-.10]],C.wood,M.wood,-1,24);
 for(const y of [.17,.29,h-.28,h-.18])ring(m,x,y,z,y>.8?.20:.17,.011,C.edge,M.wood,24)
}
function chair(m,x,z,back=false){
 const h=.80,w=1.04,d=.82;
 for(const xx of [-1,1])for(const zz of [-1,1]){let X=x+xx*.4,Z=z+zz*.31;
  m.lathe(X,0,Z,[[0,0],[.085,0],[.09,.06],[.064,.11],[.065,.27],[.052,.57],[.095,.65],[.095,.74],[0,.74]],C.wood,M.wood,-1,14)}
 bevel(m,x,.67,z,w,.14,d,C.wood,M.wood,.045);bevel(m,x,.79,z,w*.93,.19,d*.96,C.red,M.cloth,.075);
 for(const s of [-1,1]){m.box(x,.32,z+s*.31,.8,.06,.06,C.edge,M.wood);m.box(x+s*.4,.32,z,.06,.06,.62,C.edge,M.wood)}
 if(back){for(const s of [-1,1]){m.lathe(x+s*.43,.73,z-.33,[[.075,0],[.085,.1],[.06,.16],[.065,.94],[.08,1.05],[.09,1.11],[0,1.15]],C.wood,M.wood,-1,16)}
  bevel(m,x,1.54,z-.35,.94,.51,.14,C.wood,M.wood,.045);bevel(m,x,1.54,z-.26,.80,.36,.055,C.navy,M.cloth,.02);rosette(m,x,1.54,z-.225,.115,C.gold,M.gold)}
}
function flame(m,x,y,z,s){
 const p=[];for(let k=0;k<=15;k++){let t=k/15;let r=Math.pow(Math.sin(t*PI),.8)*.105*s,dy=.35*s*t;p.push([r,dy])}
 m.lathe(x,y,z,p,C.flame,M.fire,-1,18,.68);
 m.ellipsoid(x-.035*s,y+.12*s,z,.052*s,.124*s,.047*s,rgb('e58b33'),M.fire,-1,-.24,12,8);
 m.lathe(x+.02*s,y+.015*s,z+.025*s,[[0,0],[.037*s,.025*s],[.045*s,.085*s],[.03*s,.15*s],[0,.23*s]],rgb('fff3c4'),M.fire,-1,12,.7)
}
function oilLamp(m,x,y,z,s){
 m.lathe(x,y,z,[[0,0],[.17*s,0],[.18*s,.035*s],[.12*s,.07*s],[.07*s,.14*s],[.07*s,.24*s],[.16*s,.29*s],[.24*s,.34*s],[.27*s,.40*s],[.25*s,.42*s],[.21*s,.37*s],[0,.37*s]],C.bronze,M.bronze,-1,30,.75);
 let a=[x-.16*s,y+.35*s,z],b=[x-.38*s,y+.41*s,z];m.taperBetween(a,b,.10*s,.06*s,C.bronze,M.bronze,-1,14);flame(m,b[0],b[1],b[2],.66*s);
}
function carpet(m){
 // Woven banquet carpet with stepped lozenges and multiple keyline borders.
 const W=5.55,D=3.47,red=rgb('663b36'),dark=rgb('283d46'),ochre=rgb('a98b5d'),muted=rgb('80584b');
 function rect(x,z,w,d,y,c){m.quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],c,M.cloth)}
 function diamond(x,z,rx,rz,y,c){m.quad([x-rx,y,z],[x,y,z+rz],[x+rx,y,z],[x,y,z-rz],c,M.cloth)}
 rect(0,0,W*2,D*2,.014,dark);rect(0,0,W*2-.16,D*2-.16,.016,ochre);rect(0,0,W*2-.23,D*2-.23,.018,red);
 rect(0,0,W*2-.49,D*2-.49,.020,ochre);rect(0,0,W*2-.57,D*2-.57,.022,dark);rect(0,0,W*2-.90,D*2-.90,.024,muted);rect(0,0,W*2-1.03,D*2-1.03,.026,red);
 // Interlocking border motifs, small enough to keep the table as the focal point.
 for(const s of [-1,1]){
  for(let k=0;k<31;k++){let x=-5.12+k*.341,z=s*(D-.39);diamond(x,z,.13,.115,.029,ochre);diamond(x,z,.064,.052,.031,dark)}
  for(let k=0;k<18;k++){let z=-2.93+k*.345,x=s*(W-.39);diamond(x,z,.115,.13,.029,ochre);diamond(x,z,.052,.064,.031,dark)}
  for(let k=0;k<89;k++){let x=-5.43+k*.124,z=s*D;m.taperBetween([x,.019,z],[x+(rand()-.5)*.022,.013,z+s*(.09+rand()*.058)],.009,.004,ochre,M.cloth,-1,5)}
 }
 for(let x=-4.5;x<=4.6;x+=1.5)for(let z=-2.1;z<=2.2;z+=1.4){
  diamond(x,z,.52,.54,.029,dark);diamond(x,z,.40,.42,.031,ochre);diamond(x,z,.34,.35,.033,red);diamond(x,z,.21,.23,.035,dark);diamond(x,z,.095,.11,.037,ochre);
 }
}
function table(m){
 const w=8.65,d=3.25;
 // Separate softened planks, inset apron and carved legs.
 for(let i=0;i<6;i++)bevel(m,0,1.49,-d/2+(i+.5)*d/6,w,.19,d/6-.008,tone(C.edge,.85+rand()*.18),M.wood,.029);
 for(const s of [-1,1]){bevel(m,0,1.29,s*(d/2-.14),w-.25,.28,.16,C.wood,M.wood,.035);bevel(m,s*(w/2-.15),1.29,0,.16,.28,d-.27,C.wood,M.wood,.035);
  bevel(m,0,1.385,s*(d/2-.054),w-.1,.035,.052,C.gold,M.bronze,.008);
  for(let i=0;i<15;i++){let x=-3.9+i*.56;if(s===1)rosette(m,x,1.265,s*(d/2-.055),.084,C.edge,M.wood)}
  for(const t of [-1,1])leg(m,s*(w/2-.31),t*(d/2-.30),1.48)}
 runner(m);
 const y=1.60;
 // Hero still life: substantial, individually modelled vessels and varied produce.
 ewer(m,.47,y,-.20,1.14,C.bronze,M.bronze);
 ewer(m,-2.85,y,-.63,.79,rgb('a65f3d'),M.clay);
 ewer(m,3.20,y,-.75,.86,rgb('685b47'),M.bronze);
 bowl(m,1.85,y,.55,1.02,C.silver,M.silver);
 grapes(m,1.72,y+.41,.52,.91);grapes(m,2.08,y+.35,.74,.72,true);
 bowl(m,-1.43,y,.35,.93,C.bronze,M.bronze);
 for(let i=0;i<5;i++){let a=i/5*TAU;fruit(m,-1.43+Math.cos(a)*.29,y+.34,.35+Math.sin(a)*.29,.98,i%2)}
 fruit(m,-1.37,y+.58,.36,1.05,0);
 plate(m,-3.07,y,.65,1.16,C.silver,M.silver);
 bread(m,-3.22,y+.23,.52,1.09);bread(m,-2.86,y+.22,.76,.95);bread(m,-3.12,y+.36,.73,.88);
 plate(m,3.34,y,.69,1.05,C.gold,M.bronze);
 bread(m,3.41,y+.23,.72,1.0);fruit(m,3.05,y+.25,.54,.9,2);fruit(m,3.5,y+.23,.39,1.1,2);
 for(const [x,z,s,material] of [[-3.88,-.17,.80,M.gold],[-2.03,-.89,.84,M.silver],[-.49,-.96,.88,M.gold],[1.45,-.93,.80,M.silver],[2.52,-.63,.72,M.gold],[3.88,.14,.77,M.silver],[-.31,1.11,.78,M.gold]]){
  cup(m,x,y,z,s,material===M.gold?C.gold:C.silver,material);
 }
 oilLamp(m,-.23,y,-.05,.78);
 plate(m,.65,y,1.05,.56,C.silver,M.silver);fruit(m,.65,y+.18,1.05,.60,2);
 for(const [x,z] of [[-2.05,2.25],[2.69,2.35],[-3.35,-2.23],[-1.68,-2.23],[0,-2.23],[1.68,-2.23],[3.35,-2.23]])chair(m,x,z,z<0);
}
function column(m,x,z){
 const s=C.stone;
 for(const [y,w,h] of [[.13,1.75,.26],[.34,1.48,.17],[.49,1.22,.16]])bevel(m,x,y,z,w,h,w,tone(s,.85),M.plaster,.045);
 m.lathe(x,0,z,[[.65,.5],[.68,.54],[.68,.65],[.58,.71],[.52,.78],[.51,1.08],[.50,1.18],[.47,5.9],[.48,6.65],[.55,6.84],[.65,6.91],[.65,7.05],[.55,7.12],[.74,7.42],[.78,7.54]],s,M.plaster,-1,44);
 for(const [y,r] of [[.73,.59],[.99,.53],[1.15,.51],[5.87,.48],[6.65,.49],[6.94,.65],[7.05,.65],[7.48,.76]])ring(m,x,y,z,r,.024,y<1.2||y>6.5?C.bronze:rgb('73604b'),y<1.2||y>6.5?M.bronze:M.plaster,40);
 // Reed-like relief and petals beneath the capital.
 for(let i=0;i<36;i++){const a=i/36*TAU;const pt=(r,y,theta)=>[x+r*Math.cos(theta),y,z+r*Math.sin(theta)];m.tri(pt(.52,.78,a),pt(.529,.91,a-.045),pt(.52,1.05,a),C.navy,M.blue);m.tri(pt(.52,.78,a),pt(.529,.91,a+.045),pt(.52,1.05,a),C.navy,M.blue)}
 for(let i=0;i<20;i++){let a=i/20*TAU,cos=Math.cos(a),sin=Math.sin(a);m.taperBetween([x+.503*cos,1.24,z+.503*sin],[x+.479*cos,5.81,z+.479*sin],.025,.024,tone(s,.91),M.plaster,-1,7);
  const p=[];for(let j=0;j<=9;j++){let t=j/9,r=.52+.19*t;p.push([x+r*cos,6.93+t*.48,z+r*sin])}tube(m,p,t=>.048+.03*t,C.bronze,M.bronze,8)}
 bevel(m,x,7.64,z,1.73,.19,1.73,C.navy,M.blue,.035);bevel(m,x,7.83,z,1.93,.19,1.93,C.stone,M.plaster,.04)
}
function sconce(m,x,z){
 // A raised oil basin, curling support, wax-coloured flame.
 const y=3.45;
 m.lathe(x,y,z,[[.06,-.43],[.09,-.41],[.10,-.14],[.19,-.08],[.34,.02],[.36,.12],[.28,.15],[.26,.10],[.12,.06],[0,.06]],C.bronze,M.bronze,-1,30);
 ring(m,x,y+.11,z,.357,.018,C.gold,M.gold,32);flame(m,x,y+.15,z,1.25);
}
function panel(m,x,y,z,w,h){
 bevel(m,x,y,z,w+.13,h+.13,.13,C.stone,M.plaster,.045);
 bevel(m,x,y,z+.09,w,h,.095,C.blue,M.blue,.026);
 for(const s of [-1,1]){m.box(x+s*(w/2-.10),y,z+.16,.041,h-.17,.045,C.gold,M.gold);m.box(x,y+s*(h/2-.10),z+.16,w-.18,.041,.045,C.gold,M.gold)}
 for(let j=0;j<3;j++){let yy=y+(j-1)*h*.28;rosette(m,x,yy,z+.168,.21,C.gold,M.gold,'wall',12)}
}
function hall(m){
 const stone=C.plaster,blue=C.blue;
 // Worn limestone slabs are individually bevelled, including real joints.
 m.box(0,-.16,2,34,.28,49,rgb('675b4c'),M.floor);
 for(let j=-11;j<=17;j++)for(let i=-7;i<=7;i++){let x=i*1.7+(j%2)*.85,z=j*1.45;bevel(m,x,-.037,z,1.682,.081,1.432,tone(C.stone,.74+rand()*.22),M.floor,.016)}
 // Tall architectural rhythm, layered glazed brick dados and carved dado caps.
 for(const s of [-1,1]){
  m.box(s*10.8,4.4,3,0.66,8.8,40,stone,M.plaster);m.box(s*10.43,1.40,3,.19,2.8,40,blue,M.blue);
  for(const [y,h,d,c,mat] of [[.18,.24,.30,C.stone,M.plaster],[2.86,.13,.30,C.gold,M.bronze],[3.10,.30,.22,C.navy,M.blue],[3.30,.085,.30,C.gold,M.gold],[7.93,.36,.30,C.navy,M.blue],[7.67,.08,.4,C.gold,M.bronze]])m.box(s*10.34,y,3,d,h,40,c,mat);
  for(let j=0;j<6;j++){let z=-12+j*5.9;column(m,s*7.9,z);
   if(j<5){let pz=z+2.90;bevel(m,s*10.32,4.92,pz,.18,2.73,3.90,C.stone,M.plaster,.045);m.box(s*10.18,4.92,pz,.12,2.40,3.54,C.navy,M.blue);
   for(const t of [-1,1]){m.box(s*10.10,4.92+t*1.12,pz,.05,.045,3.29,C.gold,M.gold);m.box(s*10.10,4.92,pz+t*1.62,.05,2.24,.045,C.gold,M.gold)}
   // Alternating eight-petal rosettes and stylised sacred-tree ornament, in glazed brick.
   const cx=s*10.07;
   for(const zz of [-1.13,1.13])for(const yy of [4.28,5.57]){
    for(let k=0;k<8;k++){let a=k/8*TAU;const pt=(r,t)=>[cx,yy+Math.cos(t)*r,pz+zz+Math.sin(t)*r];m.tri(pt(.05,a),pt(.16,a-.27),pt(.24,a),C.gold,M.gold);m.tri(pt(.05,a),pt(.24,a),pt(.16,a+.27),C.gold,M.gold)}
   }
   m.box(cx,4.92,pz,.045,1.63,.07,C.gold,M.gold);
   for(let k=0;k<5;k++){let yy=4.30+k*.29,rr=.55-.055*k;
    for(const t of [-1,1]){const pt=[[cx,yy,pz],[cx,yy+.21,pz+t*rr],[cx,yy+.10,pz+t*rr*.60],[cx,yy+.015,pz+t*rr*.23]];m.quad(...pt,C.gold,M.gold)}
   }
   m.ellipsoid(cx,5.78,pz,.04,.14,.14,C.gold,M.gold,-1,0,12,8);
   }if(j<4)sconce(m,s*7.9,z+.91);
  }
  bevel(m,s*7.9,8.15,1.9,2.0,.48,35,C.stone,M.plaster,.052);m.box(s*7.9,8.46,1.9,1.91,.18,35,C.navy,M.blue)
 }
 // Rear wall has a genuine recessed opening, not a dark shape painted on it.
 const Z=-15.1;for(const s of [-1,1]){m.box(s*6.71,4.4,Z,8.18,8.8,.65,stone,M.plaster);
  m.box(s*6.71,1.44,Z+.41,8.1,2.88,.25,blue,M.blue);for(let i=0;i<2;i++)panel(m,s*(4.0+i*3.45),4.47,Z+.41,2.65,2.35);
  for(const yy of [2.89,3.27,7.77])m.box(s*6.71,yy,Z+.56,8.10,.105,.17,C.gold,M.bronze);
  bevel(m,s*2.25,2.15,Z+.38,.56,4.3,.75,C.stone,M.plaster,.045);
  bevel(m,s*2.22,2.17,Z+.83,.15,4.3,.17,C.gold,M.bronze,.02)
 }
 m.box(0,8.19,Z,5.25,1.23,.65,stone,M.plaster);
 const arch=(r,t,col,mat,z)=>{for(let i=0;i<44;i++){let a=i/44*PI,b=(i+1)/44*PI;const p=(rad,t,Z)=>[Math.cos(t)*rad,4.3+Math.sin(t)*rad,Z];const q=[p(r,a,z),p(r,b,z),p(r+t,b,z),p(r+t,a,z)];m.quad(...q,col,mat);m.quad(q[0],q[1],p(r,b,z-.58),p(r,a,z-.58),col,mat)}};
 arch(1.98,.64,C.navy,M.blue,Z+.55);
 for(let i=0;i<13;i++){const t=(i+.5)/13*PI;rosette(m,Math.cos(t)*2.30,4.3+Math.sin(t)*2.30,Z+.58,.115,C.gold,M.gold,'wall',8)}arch(2.62,.16,C.gold,M.bronze,Z+.59);arch(1.98,.086,C.gold,M.bronze,Z+.61);
 m.box(0,3.9,Z-4.5,5.8,7.8,.35,rgb('292a2b'),M.plaster);m.box(0,.2,Z-2.2,4.1,.4,4.0,C.stone,M.plaster);
 for(const s of [-1,1]){m.box(s*2.01,2.15,Z-2.3,.26,4.3,4.0,C.navy,M.blue);sconce(m,s*2.9,Z+1.05)}
 m.box(0,8.05,Z+.48,22,.42,.32,C.navy,M.blue);
 // Timbers form a deep coffered ceiling. Omitting them from the direct-shadow
 // pass preserves the warm light entering from the open end of the hall.
 m.banquetShadowCount=m.v.length/11;
 m.box(0,8.97,2.5,22,.24,40,rgb('58432e'),M.wood);
 for(let j=0;j<9;j++){const z=-14+j*4.4;bevel(m,0,8.52,z,22,.65,.58,C.wood,M.wood,.055);m.box(0,8.24,z,22,.06,.40,C.edge,M.wood);
  for(let i=-4;i<=4;i++){let x=i*2.55;bevel(m,x,8.73,z+2.2,.27,.35,3.82,C.wood,M.wood,.032)}}
}
export function buildRoyalBanquet(m){
 seed=1024;table(m);carpet(m);
 hall(m);
}

// Shared workshop primitives. Their existing banquet geometry is unchanged.
export { C as palaceColours, M as palaceMaterials, bevel, tube, ring, rosette, cup, bowl, plate, ewer, bread, grapes, fruit, oilLamp, flame };
export function resetPalaceProps(seedValue){seed=seedValue;}
