/* Study 6 – an original, atmospheric Neo-Babylonian audience chamber.
   The empty throne is an architectural interpretation, not a depiction
   of Daniel, Nebuchadnezzar, or a claimed reconstruction of their palace. */
import {bevel,ring,rosette,tube} from './banquet.js';
import {glazedAnimal} from './babylon.js';

const PI=Math.PI,TAU=PI*2;
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const C={stone:rgb('b29d80'),step:rgb('776e61'),basalt:rgb('4d4e4c'),mortar:rgb('716351'),plaster:rgb('99816a'),
 blue:rgb('173f63'),navy:rgb('102a47'),lapis:rgb('244c72'),ochre:rgb('c39852'),ivory:rgb('cbb78c'),
 cedar:rgb('745139'),wood:rgb('4e3428'),gold:rgb('bc9251'),lightGold:rgb('d5b371'),bronze:rgb('9e7544'),
 wine:rgb('744054'),burgundy:rgb('542e43'),red:rgb('784249'),dark:rgb('292720'),linen:rgb('b9a07b')};
const M={plaster:43,glaze:44,stone:45,wood:46,cloth:47,gold:2,bronze:4,fire:8};
let seed=29411;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const tone=(c,k)=>c.map(v=>Math.min(1,v*k));
const trim=(m,x,y,z,w,h,d,c=C.stone,mat=M.stone,b=.035)=>bevel(m,x,y,z,w,h,d,c,mat,b);
function transform(m,start,x,z,angle){
 const cs=Math.cos(angle),sn=Math.sin(angle);
 for(let i=start;i<m.v.length;i+=11){let a=m.v[i],b=m.v[i+2],na=m.v[i+3],nb=m.v[i+5];m.v[i]=x+a*cs+b*sn;m.v[i+2]=z-a*sn+b*cs;m.v[i+3]=na*cs+nb*sn;m.v[i+5]=-na*sn+nb*cs;}
}
function rotated(m,x,z,angle,fn){let i=m.v.length;fn();transform(m,i,x,z,angle)}
// Rounded masonry modules catch real rim light. Individual paving has
// staggered courses and softly irregular surface heights.
function paving(m){
 m.box(0,-.15,.0,19,.29,31,C.mortar,M.stone);
 for(let j=0,z=-14;z<14;j++){
  const d=Math.min(14-z,.93+rand()*.44);let x=-8.68;
  while(x<8.67){const w=Math.min(8.68-x,(x===-8.68&&j%2?.55:1.13+rand()*.42));
   const c=tone(C.stone,.88+rand()*.22);
   trim(m,x+w/2,-.055+(rand()-.5)*.014,z+d/2,w-.022,.120,d-.023,c,M.stone,.019);x+=w}
  z+=d;
 }
}
// Moulded glazed frieze with cream and ochre rosettes, each modelled in relief.
function frieze(m,x,y,z,w,petals=true){
 trim(m,x,y,z,w,.40,.095,C.navy,M.glaze,.016);
 for(const a of [-1,1]){
  trim(m,x,y+a*.225,z+.02,w,.075,.10,C.ochre,M.glaze,.010);
  trim(m,x,y+a*.29,z+.011,w,.042,.08,C.ivory,M.glaze,.008);
 }
 if(petals)for(let i=0,n=Math.floor(w/.47);i<n;i++){
  const xx=x-w/2+(i+.5)*w/n;
  rosette(m,xx,y,z+.057,.128,i%2?C.ivory:C.ochre,M.glaze,'wall',8);
 }
}
function jamb(m,x,y0,y1,z){
 trim(m,x,(y0+y1)/2,z,.45,y1-y0,.33,C.lapis,M.glaze,.025);
 for(const s of [-1,1])trim(m,x+s*.22,(y0+y1)/2,z+.14,.07,y1-y0,.14,C.ochre,M.glaze,.012);
 for(let y=y0+.30;y<y1-.1;y+=.44)rosette(m,x,y,z+.18,.13,C.ivory,M.glaze);
}
function panel(m,x,y,z,w,h,animal=true){
 trim(m,x,y,z,w,h,.17,C.blue,M.glaze,.025);
 for(const a of [-1,1]){
  trim(m,x+a*(w/2-.16),y,z+.1,.09,h-.22,.085,C.ochre,M.glaze,.010);
  trim(m,x,y+a*(h/2-.16),z+.1,w-.23,.09,.085,C.ochre,M.glaze,.010);
 }
 if(animal){
  glazedAnimal(m,'lion',x,y-.13,z+.104,Math.min(.90,w/2.9),0,x>0,false);
  for(let i=0;i<Math.floor(w/.58);i++)rosette(m,x-w/2+.31+i*.58,y+h/2-.39,z+.11,.115,C.ochre,M.glaze);
 }
}
function pier(m,x,z,h=8.8){
 // Neo-Babylonian square brick pilaster, recessed shoulder and moulded base.
 trim(m,x,.23,z,1.9,.46,1.80,C.basalt,M.stone,.065);
 trim(m,x,.53,z,1.73,.16,1.62,C.ochre,M.glaze,.026);
 trim(m,x,.79,z,1.57,.37,1.49,C.navy,M.glaze,.035);
 trim(m,x,1.05,z,1.49,.15,1.42,C.ivory,M.glaze,.023);
 trim(m,x,(h+1.13)/2,z,1.28,h-1.13,1.23,C.plaster,M.plaster,.04);
 // Real inset vertical glazed bands facing the aisle and on the front.
 for(const a of [-1,1]){
  rotated(m,x,z,a*PI/2,()=>{
   trim(m,0,3.72,.625,.93,5.13,.085,C.blue,M.glaze,.017);
   for(const b of [-1,1])trim(m,b*.43,3.72,.68,.06,5.14,.075,C.ochre,M.glaze,.01);
   for(let i=0;i<9;i++)rosette(m,0,1.42+i*.53,.68,.16,i%2?C.ivory:C.ochre,M.glaze);
  });
 }
 trim(m,x,3.73,z+.63,1.0,5.1,.11,C.blue,M.glaze,.017);
 for(const s of [-1,1])trim(m,x+s*.44,3.73,z+.69,.065,5.11,.08,C.ochre,M.glaze,.01);
 for(let i=0;i<9;i++)rosette(m,x,1.43+i*.53,z+.69,.16,i%2?C.ivory:C.ochre,M.glaze);
 for(const [y,w,d,h0,c,mat] of [[6.42,1.47,1.4,.17,C.ochre,M.glaze],[6.62,1.62,1.55,.22,C.navy,M.glaze],[6.87,1.78,1.64,.22,C.stone,M.stone],[7.20,1.61,1.51,.38,C.plaster,M.plaster],[h-.20,1.82,1.76,.37,C.stone,M.stone],[h+.07,1.99,1.91,.16,C.cedar,M.wood]])trim(m,x,y,z,w,h0,d,c,mat,.035);
}
function sideWall(m,side){
 const X=side*8.76,lo=-13.2,hi=13.15;
 // A solid plinth below the clerestory and true, open upper window bays.
 m.box(X,2.49,0,.57,4.98,26.36,C.plaster,M.plaster);
 m.box(X,8.63,0,.57,1.09,26.36,C.plaster,M.plaster);
 const gaps=[[-11.1,-7.5],[-6.35,-2.20],[-1.05,3.1],[4.25,8.4],[9.55,11.9]];
 let last=lo;
 for(const [a,b] of gaps){
  if(a>last)m.box(X,6.35,(a+last)/2,.57,2.76,a-last,C.plaster,M.plaster);
  trim(m,X-side*.09,5.01,(a+b)/2,.76,.18,b-a+.12,C.stone,M.stone,.035);
  trim(m,X-side*.09,7.71,(a+b)/2,.76,.18,b-a+.12,C.stone,M.stone,.035);
  // Architrave and slender cedar lattice. Sky is physically exposed between spars.
  for(const end of [a,b])trim(m,X-side*.09,6.36,end,.76,2.68,.21,C.cedar,M.wood,.024);
  for(let j=1;j<4;j++)trim(m,X+side*.05,6.36,a+(b-a)*j/4,.21,2.50,.082,C.wood,M.wood,.018);
  for(const y of [5.84,6.85])trim(m,X+side*.04,y,(a+b)/2,.21,.075,b-a,C.cedar,M.wood,.014);
  last=b;
 }
 if(last<hi)m.box(X,6.35,(last+hi)/2,.57,2.76,hi-last,C.plaster,M.plaster);
 rotated(m,X-side*.315,0,-side*PI/2,()=>{
  trim(m,0,.61,0,26.1,1.18,.15,C.navy,M.glaze,.025);
  frieze(m,0,1.38,.045,26.1,true);
  trim(m,0,2.55,0,26.1,1.93,.11,C.blue,M.glaze,.02);
  for(let i=0;i<9;i++)glazedAnimal(m,'lion',-11.55+i*2.89,2.52,.067,.89,0,side===1,true);
  frieze(m,0,3.87,.04,26.1,true);
  trim(m,0,4.56,.02,26.1,.68,.18,C.navy,M.glaze,.019);
 });
}
function backWall(m){
 m.box(0,4.55,-13.43,17.65,9.10,.68,C.plaster,M.plaster);
 trim(m,0,.56,-13.03,17.54,1.10,.18,C.basalt,M.stone,.035);
 trim(m,0,4.58,-12.99,16.8,6.67,.16,C.navy,M.glaze,.033);
 // Central elevated throne is framed by a deep glazed-brick niche, not an image.
 trim(m,0,4.72,-12.75,7.35,6.70,.42,C.blue,M.glaze,.065);
 for(const a of [-1,1]){
  jamb(m,a*3.33,1.47,7.73,-12.47);
  jamb(m,a*7.84,1.43,7.65,-12.84);
  for(const y of [2.71,5.51])panel(m,a*5.57,y,-12.82,3.79,2.35,true);
 }
 for(const y of [1.45,7.77])frieze(m,0,y,-12.45,7.45,true);
 // Upper central panel: authentic-looking ornamental floral bands, no writing.
 for(let row=0;row<3;row++)for(let i=0;i<7;i++){
  let x=-2.55+i*.85,y=5.48+row*.67;
  rosette(m,x,y,-12.49,.175,row%2?C.ivory:C.ochre,M.glaze,'wall',10);
 }
 for(const y of [4.87,7.39]){
  trim(m,0,y,-12.43,5.92,.075,.15,C.ochre,M.glaze,.014);
  trim(m,0,y+.115,-12.46,5.92,.037,.085,C.ivory,M.glaze,.008);
 }
 frieze(m,0,8.59,-12.98,17.48,true);
}
// Curved physical upholstery, shaped along every face. Pattern runs through
// the woven surface, not an image of the throne.
function cushion(m,x,y,z,w,h,d,c,vertical=false){
 const N=28,K=24,pts=[];
 for(let j=0;j<=K;j++)for(let i=0;i<=N;i++){
  let u=i/N*2-1,v=j/K*2-1,ed=Math.pow(Math.abs(u),6)+Math.pow(Math.abs(v),6);
  let U=u*(1-.105*Math.pow(Math.abs(v),8)),V=v*(1-.105*Math.pow(Math.abs(u),8));
  let bulge=.66+.29*Math.max(0,1-ed)+.015*Math.sin(u*16+v*5)*Math.sin(v*18);
  let a=x+U*w/2,b=y+V*h/2,c0=z+d*bulge*.5;
  pts.push(vertical?[a,b,c0]:[a,y+h*bulge*.56,z+V*d/2]);
 }
 for(let j=0;j<K;j++)for(let i=0;i<N;i++){
  const a=pts[j*(N+1)+i],b=pts[j*(N+1)+i+1],d0=pts[(j+1)*(N+1)+i],e=pts[(j+1)*(N+1)+i+1];
  m.quad(a,b,e,d0,c,M.cloth);
 }
 const contour=[];for(let i=0;i<=N;i++)contour.push(pts[i]);for(let j=1;j<=K;j++)contour.push(pts[j*(N+1)+N]);for(let i=N-1;i>=0;i--)contour.push(pts[K*(N+1)+i]);for(let j=K-1;j>=0;j--)contour.push(pts[j*(N+1)]);
 for(let i=0;i<contour.length-1;i++){
  const a=contour[i],b=contour[i+1],A=a.slice(),B=b.slice();
  if(vertical){A[2]=z-d/2;B[2]=z-d/2}else{A[1]=y-h/2;B[1]=y-h/2}
  m.quad(a,b,B,A,tone(c,.85),M.cloth);
 }
 tube(m,contour,.021,C.lightGold,M.gold,7);
}
function beadRow(m,x,y,z,w,r=.041){
 for(let i=0,n=Math.ceil(w/(r*2.1));i<n;i++)
  m.ellipsoid(x-w/2+(i+.5)*w/n,y,z,r,r*.78,r*.80,C.gold,M.gold,-1,0,8,5);
}
function chased(m,x,y,z,w,h){
 // Delicate repoussé frame: ridges and repeating floral bosses on raised gold.
 trim(m,x,y,z,w,h,.079,C.gold,M.gold,.018);
 trim(m,x,y,z+.047,w-.115,h-.115,.058,C.wood,M.wood,.012);
 for(const a of [-1,1]){
  trim(m,x+a*(w/2-.09),y,z+.078,.040,h-.08,.045,C.lightGold,M.gold,.009);
  trim(m,x,y+a*(h/2-.09),z+.078,w-.08,.04,.045,C.lightGold,M.gold,.009);
 }
 rosette(m,x,y,z+.085,Math.min(w,h)*.25,C.lightGold,M.gold,'wall',10);
}
// Shaped stylised lion-head finial. This is carved furniture (not a living
// animal): stepped mane, defined brow, muzzle, ears, round jaw and a nose.
function lionFinial(m,x,y,z,a=1){
 const P=(xx,yy,zz)=>[x+xx*a,y+yy*a,z+zz*a];
 const E=(xx,yy,zz,rx,ry,rz,c=C.gold,n=28)=>m.ellipsoid(...P(xx,yy,zz),rx*a,ry*a,rz*a,c,M.gold,-1,0,n,14);
 E(0,-.028,-.025,.247,.295,.294,C.gold);E(0,.043,.13,.184,.204,.181,C.lightGold);
 E(0,-.082,.228,.174,.102,.153,C.gold);E(0,-.158,.216,.125,.053,.111,tone(C.gold,.75));
 // Sculpted triangular nose and subtle incised split below it.
 const a0=P(-.079,.018,.357),b0=P(.079,.018,.357),c0=P(0,-.044,.373),d0=P(0,.038,.327);
 m.tri(a0,b0,c0,tone(C.gold,.56),M.gold);m.tri(a0,d0,b0,tone(C.gold,.56),M.gold);
 m.tri(a0,c0,d0,tone(C.gold,.62),M.gold);m.tri(b0,d0,c0,tone(C.gold,.62),M.gold);
 tube(m,[P(0,-.033,.369),P(0,-.081,.372),P(-.045,-.107,.345)],.008*a,tone(C.gold,.45),M.gold,6);
 for(const s of [-1,1]){
  E(s*.172,.177,.045,.065,.067,.070,C.gold,20);
  E(s*.172,.178,.093,.036,.035,.011,tone(C.gold,.63),16);
  E(s*.106,.079,.259,.060,.023,.024,tone(C.gold,.48),22);
  E(s*.104,.083,.278,.031,.011,.012,tone(C.lightGold,.87),20);
  E(s*.076,-.036,.312,.069,.059,.050,C.lightGold,24);
  E(s*.150,-.002,.205,.051,.072,.055,C.gold,24);
  tube(m,[P(s*.033,.126,.269),P(s*.093,.136,.273),P(s*.161,.117,.238)],.017*a,C.gold,M.gold,10);
  tube(m,[P(s*.045,.074,.279),P(s*.100,.064,.282),P(s*.157,.080,.245)],.007*a,tone(C.gold,.67),M.gold,7);
  // Carved muzzle marks and shallow curved incisions in the metal.
  for(let k=0;k<5;k++)E(s*(.047+.021*(k%3)),-.050-.023*Math.floor(k/3),.354-.006*(k%3),.007,.006,.004,tone(C.gold,.55),8);
  for(let i=0;i<17;i++){
   const angle=-1.28+i*.16,yy=.031+Math.sin(angle)*.267,xx=s*(.213+.028*Math.cos(angle));
   tube(m,[P(xx,yy,.116),P(s*(.242+.029*Math.cos(angle)),yy-.027,.025),P(s*.233,yy-.068,-.085),P(s*.192,yy-.116,-.171)],t=>a*(.021+.013*Math.sin(t*PI)-.014*t),tone(C.gold,.79+rand()*.24),M.gold,9);
  }
  for(let i=0;i<9;i++){
   let t=i/8,yy=-.25+t*.46;
   tube(m,[P(s*.183,yy,.087),P(s*.233,yy-.029,.03),P(s*.242,yy-.06,-.045)],.014*a,tone(C.lightGold,.90),M.gold,8);
  }
 }
}
function throne(m){
 const z=-9.05,Y=1.17;
 // Worn wide stone steps, realistic nosings, side returns and a raised dais.
 for(let j=0;j<5;j++){
  const h=.234,front=-5.01-j*.48,rear=-12.32,w=8.00-j*.39;
  trim(m,0,(j+.5)*h,(front+rear)/2,w,h,front-rear,j===4?C.basalt:C.step,M.stone,.044);
  trim(m,0,(j+1)*h-.034,front-.035,w+.10,.071,.155,C.basalt,M.stone,.023);
  if(j<4){for(let i=0;i<8;i++)trim(m,-w/2+(i+.5)*w/8,(j+.48)*h,front+.012,w/8-.013,h-.095,.058,tone(C.navy,.90+rand()*.14),M.glaze,.011)}
  for(const x of [-w/2+.24,w/2-.24])trim(m,x,(j+1)*h+.012,front-.36,.21,.04,.57,C.ochre,M.glaze,.009);
 }
 // Four gilded cedar legs, joined by carved box-frame rails.
 const legs=1.06,depth=.78;
 for(const s of [-1,1])for(const t of [-1,1]){
  const X=s*legs,Z=z+t*depth;
  trim(m,X,Y+.085,Z,.43,.17,.44,C.gold,M.gold,.055);
  trim(m,X,Y+.24,Z,.33,.14,.33,C.wood,M.wood,.025);
  m.lathe(X,Y+.31,Z,[[.17,0],[.176,.11],[.124,.20],[.105,.40],[.113,.63],[.164,.78],[.164,.90]],C.cedar,M.wood,-1,28);
  for(const q of [.32,.49,.97,1.11])ring(m,X,Y+q,Z,q<.6?.149:.164,.021,C.gold,M.gold,32);
  for(let j=0;j<9;j++){let a=j/9*TAU;const x=X+.125*Math.cos(a),zz=Z+.125*Math.sin(a);m.taperBetween([x,Y+.51,zz],[x,Y+.91,zz],.015,.012,C.gold,M.gold,-1,7)}
 }
 trim(m,0,Y+1.14,z,2.64,.33,2.23,C.cedar,M.wood,.060);
 trim(m,0,Y+1.31,z,2.74,.115,2.24,C.gold,M.gold,.04);
 trim(m,0,Y+.94,z+.97,2.34,.37,.21,C.gold,M.gold,.035);
 trim(m,0,Y+.94,z+1.095,2.12,.22,.075,C.navy,M.glaze,.014);
 for(let i=0;i<7;i++)rosette(m,-.84+i*.28,Y+.94,z+1.141,.077,C.lightGold,M.gold);
 beadRow(m,0,Y+1.15,z+1.135,2.39,.037);
 for(const s of [-1,1])trim(m,s*1.18,Y+.96,z,.22,.35,1.82,C.gold,M.gold,.035);
 cushion(m,0,Y+1.49,z+.02,2.42,.31,2.0,C.wine,false);
 // Tall sculpted back in a gilded wooden frame, with a velvet-like woven insert.
 trim(m,0,Y+2.53,z-.93,2.68,2.36,.24,C.cedar,M.wood,.09);
 trim(m,0,Y+2.53,z-.777,2.51,2.21,.11,C.gold,M.gold,.055);
 trim(m,0,Y+2.53,z-.704,2.23,1.95,.12,C.wood,M.wood,.044);
 cushion(m,0,Y+2.53,z-.60,2.14,1.84,.24,C.burgundy,true);
 // Delicate embossed rosette medallion and perimeter pins, not lettering.
 rosette(m,0,Y+2.68,z-.45,.34,C.gold,M.gold,'wall',12);
 for(const a of [-1,1])for(const b of [-1,1]){
  rosette(m,a*.70,Y+2.53+b*.57,z-.478,.135,C.lightGold,M.gold,'wall',8);
 }
 for(const a of [-1,1])for(let i=0;i<13;i++){
  const yy=Y+1.72+i*.132,x=a*.95;
  m.quad([x-.032,yy,z-.477],[x,yy+.044,z-.477],[x+.032,yy,z-.477],[x,yy-.044,z-.477],tone(C.gold,.86),M.gold);
 }
 for(const a of [-1,1]){
  for(let i=0;i<10;i++)m.ellipsoid(a*1.19,Y+1.58+i*.205,z-.66,.040,.040,.034,C.lightGold,M.gold,-1,0,10,6);
  // Turned upright with layered mouldings and rosette panels.
  m.lathe(a*1.39,Y+1.12,z-.93,[[.17,0],[.24,.09],[.17,.24],[.15,1.95],[.23,2.15],[.22,2.29],[.16,2.37],[.0,2.55]],C.gold,M.gold,-1,42);
  for(const yy of [1.31,1.48,3.12,3.30])ring(m,a*1.39,Y+yy,z-.93,.195,.027,C.lightGold,M.gold,32);
  for(let i=0;i<5;i++)chased(m,a*1.39,Y+1.72+i*.27,z-.73,.24,.22);
  // Armrests carried by stylised lion forelegs, curved gilded hand-rests.
  const X=a*1.35;
  trim(m,X,Y+1.24,z+.78,.48,.10,.51,C.gold,M.gold,.04);
  m.ellipsoid(X,Y+1.86,z+.77,.215,.295,.198,C.gold,M.gold,-1,0,36,24);
  m.ellipsoid(X,Y+1.61,z+.74,.173,.236,.157,tone(C.gold,.90),M.gold,-1,0,32,20);
  for(const f of [-1,1]){
   const a=X+f*.093;
   m.ellipsoid(a,Y+1.68,z+.88,.105,.225,.104,C.gold,M.gold,-1,0,28,18);
   m.lathe(a,Y+1.28,z+.93,[[.077,0],[.084,.12],[.062,.24],[.076,.36],[.092,.45],[.084,.53]],C.lightGold,M.gold,-1,30);
   m.ellipsoid(a,Y+1.30,z+1.005,.106,.061,.157,C.gold,M.gold,-1,0,24,13);
   for(let j=0;j<3;j++)m.ellipsoid(a+(j-1)*.057,Y+1.292,z+1.105,.037,.034,.070,C.lightGold,M.gold,-1,0,16,9);
   for(let i=0;i<9;i++){
    let yy=Y+1.74+i*.039;
    tube(m,[[X+f*.156,yy,z+.89],[X+f*.15,yy-.052,z+.94],[X+f*.106,yy-.103,z+.938]],.015,tone(C.gold,.84+rand()*.19),M.gold,7);
   }
  }
  trim(m,X,Y+2.02,z,.37,.25,1.86,C.cedar,M.wood,.075);
  trim(m,X,Y+2.09,z,.43,.12,1.81,C.gold,M.gold,.043);
  cushion(m,X,Y+2.19,z-.10,.27,.12,1.19,C.wine,false);
  lionFinial(m,X,Y+2.17,z+.81,1.01);
 }
 // Crown of the chair: stylised central palmette, stepped cornice and floral inlays.
 trim(m,0,Y+3.65,z-.92,2.89,.21,.40,C.gold,M.gold,.05);
 trim(m,0,Y+3.80,z-.92,2.56,.14,.30,C.cedar,M.wood,.035);
 trim(m,0,Y+3.93,z-.91,2.14,.13,.27,C.gold,M.gold,.03);
 for(let j=0;j<7;j++)rosette(m,-1.12+j*.374,Y+3.65,z-.70,.10,C.lightGold,M.gold);
 for(let j=-5;j<=5;j++){
  const a=j*.15,r=.44- Math.abs(j)*.033;
  let x=.54*Math.sin(j*.14),yy=Y+4.03+.37*Math.cos(j*.22);
  m.ellipsoid(x,yy,z-.88,r*.22,r*.74,.048,C.lightGold,M.gold,-1,-a,18,10);
 }
 // Modest separate footstool in front of the dais, low and solid.
 const fz=z+2.01;
 trim(m,0,Y+.13,fz,1.70,.25,.90,C.cedar,M.wood,.04);
 trim(m,0,Y+.28,fz,1.80,.12,.96,C.gold,M.gold,.035);
 cushion(m,0,Y+.40,fz,1.58,.16,.78,C.wine);
 for(let i=0;i<5;i++)rosette(m,-.64+i*.32,Y+.16,fz+.46,.083,C.lightGold,M.gold);
}
function fireTongue(m,x,y,z,s,phase){
 const n=26,k=20,pts=[],norms=[];
 // Asymmetric open tongues swept upwards around a gently curving centreline.
 for(let i=0;i<=k;i++){
  let t=i/k,width=.113*s*Math.pow(Math.sin(PI*(t*.97+.015)),.72)*(1-.38*t);
  let a=.027*s*Math.sin(phase+t*6.1)*t+.068*s*t*t,b=.036*s*Math.cos(phase+t*5.4)*t*t;
  for(let j=0;j<n;j++){
   let theta=j/n*TAU,r=width*(.84+.16*Math.sin(theta*3.+t*9.+phase));
   pts.push([x+a+Math.cos(theta)*r,y+t*.66*s,z+b+Math.sin(theta)*r*.65]);
  }
 }
 for(let i=0;i<k;i++)for(let j=0;j<n;j++){
  let j2=(j+1)%n,a=pts[i*n+j],b=pts[i*n+j2],c=pts[(i+1)*n+j2],d=pts[(i+1)*n+j];
  // The part encodes height for carefully graded flame colour and movement.
  m.quad(a,b,c,d,rgb('ff9f36'),M.fire,(i+.5)/k);
 }
}
function brazier(m,x,y,z,s=1){
 const p=[[0,0],[.37,0],[.42,.065],[.36,.135],[.21,.22],[.14,.42],[.15,.70],[.20,.78],[.28,.89],[.33,1.0],[.45,1.08],[.56,1.23],[.60,1.36],[.61,1.43],[.56,1.44],[.52,1.37],[.47,1.29],[.30,1.20],[0,1.16]].map(([r,h])=>[r*s,h*s]);
 m.lathe(x,y,z,p,C.bronze,M.bronze,-1,48);
 for(const [r,h] of [[.39,.09],[.157,.46],[.208,.78],[.56,1.28],[.6,1.40]])ring(m,x,y+h*s,z,r*s,.022*s,C.gold,M.gold,48);
 for(let j=0;j<30;j++){
  const theta=j/30*TAU,pts=[[.39,.10],[.27,.20],[.16,.42],[.15,.67],[.20,.79]].map(([r,h])=>[x+Math.cos(theta)*r*s,y+h*s,z+Math.sin(theta)*r*s]);
  tube(m,pts,.012*s,tone(C.gold,.84+rand()*.14),M.bronze,6);
 }
 for(let j=0;j<24;j++){
  const angle=TAU*j/24;const xx=x+.54*Math.cos(angle)*s,zz=z+.54*Math.sin(angle)*s;
  m.ellipsoid(xx,y+1.32*s,zz,.035*s,.037*s,.035*s,C.gold,M.gold,-1,0,9,5);
 }
 // Glowing individual embers and flickering, layered flames.
 m.lathe(x,y+1.20*s,z,[[0,0],[.47*s,0]],C.dark,M.stone,-1,32);
 for(let j=0;j<19;j++){let a=rand()*TAU,r=Math.sqrt(rand())*.43*s;
  m.ellipsoid(x+r*Math.cos(a),y+1.22*s+rand()*.035,z+r*Math.sin(a),.045*s,.043*s,.055*s,j%4?rgb('713829'):rgb('dc762a'),j%4?M.stone:M.fire,-1,rand(),12,7)}
 for(let j=0;j<11;j++){let a=j*TAU/11,r=(.12+rand()*.20)*s;fireTongue(m,x+Math.cos(a)*r,y+1.28*s,z+Math.sin(a)*r,s*(.45+rand()*.65),rand()*TAU)}
}
function carpet(m){
 const z1=-5.0,z2=12.9,w=3.55,C0=rgb('583b3e'),C1=rgb('a08a64'),C2=rgb('3c4651');
 const yy=.034;
 function rect(x,z,W,D,y,c){m.quad([x-W/2,y,z-D/2],[x-W/2,y,z+D/2],[x+W/2,y,z+D/2],[x+W/2,y,z-D/2],c,M.cloth)}
 function diamond(x,z,W,D,y,c){m.quad([x-W,y,z],[x,y,z+D],[x+W,y,z],[x,y,z-D],c,M.cloth)}
 rect(0,(z1+z2)/2,w,z2-z1,yy,C2);rect(0,(z1+z2)/2,w-.12,z2-z1-.10,yy+.002,C1);
 rect(0,(z1+z2)/2,w-.22,z2-z1-.20,yy+.004,C0);rect(0,(z1+z2)/2,w-.64,z2-z1-.36,yy+.006,rgb('674348'));
 for(let z=z1+.33;z<z2-.25;z+=.35)for(const a of [-1,1]){
  diamond(a*(w/2-.20),z,.115,.135,yy+.008,C1);diamond(a*(w/2-.20),z,.058,.071,yy+.01,C2);
 }
 for(let z=z1+.87;z<z2-.5;z+=1.40){diamond(0,z,.81,.51,yy+.009,tone(C0,1.30));diamond(0,z,.68,.40,yy+.010,C1);diamond(0,z,.59,.33,yy+.011,C0);rosette(m,0,yy+.02,z,.21,C1,M.cloth,'floor',8)}
 for(let i=0;i<135;i++){let x=-w/2+i*w/134;m.taperBetween([x,yy,z2],[x+(rand()-.5)*.03,.019,z2+.08+rand()*.05],.006,.002,C.linen,M.cloth,-1,4)}
}
export function buildRoyalAudience(m){
 seed=29411;paving(m);carpet(m);backWall(m);sideWall(m,-1);sideWall(m,1);
 // Piers define near/middle/far layers for parallax. The central processional
 // aisle is deliberately open with a clear line of sight to the throne.
 for(const x of [-6.15,6.15])for(const z of [-10.6,-4.95,1.2,7.1,12.5])pier(m,x,z);
 // Heavy timber beams above the audience hall. Roof is dark and textured.
 m.box(0,9.25,-.2,18.3,.56,27.7,C.wood,M.wood);
 for(let z=-12.8;z<13.3;z+=1.15)trim(m,0,8.94,z,17.5,.38,.24,tone(C.cedar,.77+rand()*.23),M.wood,.030);
 for(const x of [-6.15,6.15])trim(m,x,8.75,-.25,.58,.66,26.7,C.cedar,M.wood,.046);
 // Raking cornices connect the pilasters; the beams are above clerestory light.
 for(const s of [-1,1])trim(m,s*8.38,8.20,-.2,.33,.23,26.4,C.ochre,M.glaze,.026);
 // Back wall behind the visitor, an entrance rather than an open stage edge.
 for(const x of [-5.95,5.95])m.box(x,4.5,13.53,5.75,9,.58,C.plaster,M.plaster);
 m.box(0,7.92,13.53,6.2,2.19,.58,C.plaster,M.plaster);
 throne(m);
 for(const x of [-4.55,4.55]){brazier(m,x,0,-4.4,1.16);brazier(m,x,0,3.45,.90);}
 for(const x of [-2.55,2.55])brazier(m,x,1.17,-10.55,.70);
}
