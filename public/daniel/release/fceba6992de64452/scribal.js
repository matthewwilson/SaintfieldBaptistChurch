/* Study 4: an original, atmospheric interpretation of scribal training.
   Clay inscriptions are non-linguistic wedge-shaped impressions, not scripture
   or a purported transcription of an archaeological artefact. */
import { palaceColours as C,palaceMaterials as M,bevel,ring,rosette,oilLamp,resetPalaceProps } from './banquet.js';
const PI=Math.PI,TAU=2*PI;
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const T={wall:rgb('aca082'),stone:rgb('c3ae88'),sand:rgb('a99476'),brick:rgb('b19a78'),mortar:rgb('938167'),wood:rgb('775037'),end:rgb('61432e'),reed:rgb('c3a36b'),clay:rgb('b68a6a'),blue:rgb('31546a'),darkBlue:rgb('203e55'),gold:rgb('b49a5f'),mat:rgb('b0a17a'),trim:rgb('845239'),shadow:rgb('5f5143')};
const CLAY=29,REED=30,MAT=31;
let seed=70921;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const tone=(c,k)=>c.map(v=>Math.min(1,v*k));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const clayPalette=['be9575','c7a27d','ad8162','bc8f70','d0af8a','9d7257'].map(rgb);
// Incised, convex clay tablet. Wedges are actual height-field depressions,
// complete with sloping triangular sides and sharp, compressed tails.
function tablet(m,x,y,z,w,d,t,angle,c,detail=1,tilt=0){
 const nx=detail===2?164:detail===1?77:10,nz=detail===2?176:detail===1?92:13;
 const rows=detail===2?9:detail===1?7:3,cols=detail===2?5:detail===1?4:2;
 const signs=[],phase=rand()*TAU,ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
 // Each group has a different combination of vertical, lateral and oblique
 // impressions made with the same triangular end of a reed.
 const patterns=[
 [[-.30,-.16,0],[.08,-.17,0],[.13,.23,PI/2]],
 [[-.25,-.18,PI/2],[.02,.02,PI/2],[.27,.2,-.46]],
 [[-.28,-.11,.23],[.09,-.20,PI/2],[.19,.18,-.7]],
 [[-.26,-.20,0],[.23,-.04,PI/2],[.08,.25,PI/2]],
 [[-.24,-.13,-.72],[.18,-.18,.55],[.02,.23,PI/2]],
 [[-.28,-.04,PI/2],[.02,-.04,PI/2],[.29,-.04,PI/2]],
 ];
 const cellW=.83/cols,cellH=.84/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const cx=-.415+(i+.5)*cellW,cz=-.42+(j+.5)*cellH;
  const pat=patterns[Math.floor(rand()*patterns.length)];const wedges=[];
  for(const [a,b,ra] of pat){
   const ang=ra-.10+(rand()-.5)*.14,ln=cellH*(.68+rand()*.18),wi=cellW*(.27+rand()*.05);
   wedges.push([cx+a*cellW+(rand()-.5)*.009,cz+b*cellH+(rand()-.5)*.009,Math.cos(ang),Math.sin(ang),ln,wi,.011+rand()*.006]);
  }
  signs.push(wedges);
 }
 const local=(X,Y,Z)=>{let yy=Y*ct-Z*st,zz=Y*st+Z*ct;return[x+X*ca+zz*sa,y+yy,z-X*sa+zz*ca]};
 const pts=[],deps=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const u=i/nx-.5,v=j/nz-.5,U=u*2,V=v*2;
  let depression=0;
  if(detail>0&&Math.abs(u)<.447&&Math.abs(v)<.449){
   const ii=Math.floor((u+.415)/cellW),jj=Math.floor((v+.42)/cellH);
   for(let r=Math.max(0,jj-1);r<=Math.min(rows-1,jj+1);r++)for(let q=Math.max(0,ii-1);q<=Math.min(cols-1,ii+1);q++)for(const [a,b,cs,sn,len,wide,maxDepth] of signs[r*cols+q]){
    const du=(u-a)*cs+(v-b)*sn,dv=-(u-a)*sn+(v-b)*cs;
    const k=du/len+.50;if(k<0||k>1)continue;
    // Wide triangular mouth, tapering to a point at the end of the stroke.
    const half=wide*(.40*Math.max(0,1-k/.31)+.115*Math.pow(1-k,.40)+.025);
    const edge=1-Math.abs(dv)/half;if(edge<=0)continue;
    const cut=Math.min(1,edge*2.1,k*7,(1-k)*7);
    depression=Math.max(depression,cut*maxDepth*(.35+.65*Math.pow(1-k,1.35)));
   }
  }
  // Slight ridges divide lines of impressions, not an artificial grid of ink.
  const crown=t*(.48-.16*U*U-.17*V*V);
  const edge=Math.pow(Math.abs(U),8)*Math.pow(Math.abs(V),8);
  const X=w*u*(1-.105*edge)+.004*w*Math.sin(V*9+phase)*Math.pow(Math.abs(U),5),
        Z=d*v*(1-.105*edge)+.004*d*Math.sin(U*11+phase)*Math.pow(Math.abs(V),5);
  const crack=detail===2&&U<-.7&&V>.22?.0065*Math.exp(-Math.pow((U+.83+.025*Math.sin(V*19))/.012,2))*Math.sin(clamp((V-.22)/.78,0,1)*PI):0;
  const Y=crown+.0021*Math.sin(U*12+V*8+phase)+.0015*Math.cos(U*23-V*15)-depression-crack;
  pts.push(local(X,Y,Z));deps.push(depression);
 }
 const W=nx+1,ns=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const dX=sub(pts[j*W+Math.min(nx,i+1)],pts[j*W+Math.max(0,i-1)]);
  const dZ=sub(pts[Math.min(nz,j+1)*W+i],pts[Math.max(0,j-1)*W+i]);
  ns.push(norm(cross(dZ,dX)));
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=j*W+i,b=a+1,e=a+W,f=e+1;
  const col=(a,b,c0)=>tone(c,1-clamp((deps[a]+deps[b]+deps[c0])*7.2,0,.29));
  m.tri(pts[a],pts[e],pts[b],col(a,e,b),CLAY,-1,[ns[a],ns[e],ns[b]]);
  m.tri(pts[b],pts[e],pts[f],col(b,e,f),CLAY,-1,[ns[b],ns[e],ns[f]]);
 }
 const boundary=[];for(let i=0;i<=nx;i++)boundary.push(i);for(let j=1;j<=nz;j++)boundary.push(j*W+nx);for(let i=nx-1;i>=0;i--)boundary.push(nz*W+i);for(let j=nz-1;j>0;j--)boundary.push(j*W);
 const bottom=boundary.map(k=>{const i=k%W,j=Math.floor(k/W),u=i/nx-.5,v=j/nz-.5,ed=Math.pow(Math.abs(u*2),8)*Math.pow(Math.abs(v*2),8);return local(u*w*(.95-.12*ed),-t*.54,v*d*(.95-.12*ed))});
 const centre=local(0,-t*.54,0);
 for(let i=0;i<boundary.length;i++){
  const j=(i+1)%boundary.length,a=pts[boundary[i]],b=pts[boundary[j]],lo=bottom[i],hi=bottom[j];
  // Rounded bevel between the curved top and the underside.
  const mid=(p,q)=>p.map((v,k)=>v*.47+q[k]*.53);
  const ma=mid(a,lo),mb=mid(b,hi);
  m.quad(a,b,mb,ma,tone(c,.92),CLAY);m.quad(ma,mb,hi,lo,tone(c,.83),CLAY);
  m.tri(centre,lo,hi,tone(c,.79),CLAY);
 }
}
function stylus(m,x,y,z,len,angle){
 const dx=Math.cos(angle),dz=Math.sin(angle);
 const a=[x-len*.5*dx,y,z-len*.5*dz],b=[x+len*.36*dx,y,z+len*.36*dz];
 m.taperBetween(a,b,.017,.023,T.reed,REED,-1,10);
 // Flattened, triangular knife-cut writing end, with inner reed exposed.
 const side=[-dz,0,dx],P=(t,k,h)=>[x+len*t*dx+side[0]*k,y+h,z+len*t*dz+side[2]*k];
 const q=[P(.33,-.023,-.014),P(.33,.023,-.014),P(.33,0,.022),P(.50,-.025,-.010),P(.50,.025,-.010),P(.50,-.007,.004)];
 m.quad(q[0],q[1],q[4],q[3],tone(T.reed,.85),REED);m.quad(q[0],q[3],q[5],q[2],T.reed,REED);m.quad(q[2],q[5],q[4],q[1],tone(T.reed,1.1),REED);m.tri(q[3],q[4],q[5],tone(T.reed,.59),REED);
 for(const f of [-.28,.11]){const p=P(f,0,0);m.taperBetween(P(f-.009,0,0),P(f+.009,0,0),.020,.020,tone(T.reed,.78),REED,-1,10)}
}
function cup(m,x,y,z,s){
 const p=[[0,0],[.23,.01],[.255,.032],[.26,.051],[.282,.10],[.333,.19],[.35,.28],[.364,.37],[.37,.40],[.362,.414],[.345,.414],[.34,.385],[.32,.28],[.292,.19],[.22,.085],[0,.073]].map(([a,b])=>[a*s,b*s]);
 m.lathe(x,y,z,p,T.clay,M.clay,-1,48);ring(m,x,y+.36*s,z,.36*s,.008*s,tone(T.clay,.84),M.clay,48);
 m.lathe(x,y+.192*s,z,[[0,0],[.30*s,0]],rgb('7d8177'),19,-1,40);
}
function mat(m,x,z,w,d){
 const yy=.028,nx=13,nz=20,pt=(i,j)=>[x+(i/nx-.5)*w,yy+.004*Math.sin(i*1.1+j*.7),z+(j/nz-.5)*d];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const border=i===0||i===nx-1||j<2||j>=nz-2, stripe=i===1||i===nx-2;
  m.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),border?T.trim:stripe?T.darkBlue:tone(T.mat,.93+.12*rand()),MAT);
 }
 for(let i=0;i<80;i++){
  let a=x-w/2+w*i/79,l=.065+rand()*.07;
  for(const s of [-1,1])m.taperBetween([a,yy,z+s*d/2],[a+(rand()-.5)*.04,yy-.008,z+s*(d/2+l)],.005,.002,T.mat,REED,-1,4);
 }
}
function bench(m,x,z,w,d,h){
 bevel(m,x,h-.055,z,w,.11,d,T.wood,M.wood,.027);
 for(const a of [-1,1])for(const b of [-1,1]){
  bevel(m,x+a*(w/2-.13),h/2-.045,z+b*(d/2-.13),.13,h-.10,.13,T.end,M.wood,.013);
  bevel(m,x+a*(w/2-.13),.18,z,.10,.095,d-.12,T.wood,M.wood,.008);
 }
}
function station(m,x,z,hero=false,idx=0){
 mat(m,x,z+.35,2.56,2.90);
 const h=1.13,w=2.27,d=1.59;
 for(const a of [-1,1])for(const b of [-1,1]){
  const X=x+a*.92,Z=z+b*.59;
  bevel(m,X,.505,Z,.18,1.01,.19,T.wood,M.wood,.026);
  bevel(m,X,.065,Z,.245,.13,.25,T.end,M.wood,.015);
  bevel(m,X,.89,Z,.23,.19,.24,T.end,M.wood,.012);
 }
 for(const b of [-1,1]){
  bevel(m,x,.92,z+b*.64,2.02,.19,.135,T.wood,M.wood,.018);
  bevel(m,x,.31,z+b*.61,1.88,.095,.09,T.end,M.wood,.011);
 }
 for(const a of [-1,1]){bevel(m,x+a*.94,.90,z,.15,.17,1.22,T.wood,M.wood,.016);bevel(m,x+a*.94,.31,z,.10,.10,1.22,T.end,M.wood,.009)}
 for(let a=0;a<5;a++){
  bevel(m,x,h-.06,z-d/2+(a+.5)*d/5,w,.12,d/5-.008,tone(T.wood,.92+.15*rand()),M.wood,.015);
 }
 // Visible dowels at the four mortise joints and in the ends of the apron.
 for(const a of [-1,1])for(const b of [-1,1])m.lathe(x+a*.91,h+.003,z+b*.58,[[0,0],[.031,0],[.031,.004],[0,.004]],T.end,M.wood,-1,12);
 bench(m,x,z+1.20,1.30,.46,.57);
 const angle=(idx%2?.09:-.10)+(rand()-.5)*.20;
 if(hero){
  // A low sloped cedar support makes the wedge impressions visible up close.
  const X=x-.24,Z=z-.07,Y=h;
  for(const f of [-.33,.33]){
   const a=[X+f-.075,Y,Z-.45],b=[X+f+.075,Y,Z-.45],c=[X+f+.075,Y,Z+.41],d=[X+f-.075,Y,Z+.41],e=[X+f-.075,Y+.27,Z-.45],g=[X+f+.075,Y+.27,Z-.45];
   m.quad(a,b,g,e,T.end,M.wood);m.tri(a,e,d,T.wood,M.wood);m.tri(b,c,g,T.wood,M.wood);m.quad(e,g,c,d,T.wood,M.wood);m.quad(a,d,c,b,T.end,M.wood);
  }
  tablet(m,X,h+.235,Z,1.10,1.22,.155,-.12,clayPalette[0],2,.29);
 }else tablet(m,x-.22,h+.095,z+.005,.82,1.02,.15,angle,clayPalette[(idx+1)%clayPalette.length],1);
 tablet(m,x+.67,h+.075,z-.31,.46,.56,.13,-.29+idx*.14,clayPalette[(idx+3)%clayPalette.length],hero?1:0);
 stylus(m,x+.37,h+.031,z+.36,.74,-.48+idx*.28);
 stylus(m,x-.68,h+.029,z-.42,.57,.20+idx*.12);
 cup(m,x-.80,h+.002,z+.40,.48);
 m.ellipsoid(x+.70,h+.060,z+.28,.14,.061,.115,clayPalette[2],CLAY,-1,.2,18,10);
 if(hero){
  tablet(m,x+.71,h+.065,z-.65,.36,.23,.095,-.09,clayPalette[4],0);
  for(let i=0;i<9;i++){
   const xx=x+.49+(rand()-.5)*.10,zz=z-.08+(rand()-.5)*.10;
   stylus(m,xx,h+.05+i*.005,zz,.45+rand()*.11,-1.07+(rand()-.5)*.14);
  }
  // Broken chips and traces of clay from handling and shaping the tablet.
  for(let i=0;i<16;i++){
   let xx=x-.50+(rand()-.5)*.55,zz=z+.65+(rand()-.5)*.15;
   m.ellipsoid(xx,h+.007,zz,.013+rand()*.023,.004+rand()*.006,.008+rand()*.016,clayPalette[2],CLAY,-1,rand(),8,5);
  }
 }
}
function rotateLast(m,start,x,z,angle){
 const c=Math.cos(angle),s=Math.sin(angle);
 for(let i=start;i<m.v.length;i+=11){const a=m.v[i]-x,b=m.v[i+2]-z,nx=m.v[i+3],nz=m.v[i+5];m.v[i]=x+a*c+b*s;m.v[i+2]=z-a*s+b*c;m.v[i+3]=nx*c+nz*s;m.v[i+5]=-nx*s+nz*c;}
}
function shelves(m,x,z,mirror=false){
 const W=3.48,H=3.39;
 bevel(m,x,.18,z,W,.34,.91,T.stone,M.plaster,.035);
 m.box(x,1.94,z-.38,W,3.19,.16,T.shadow,M.wood);
 for(let j=0;j<=4;j++)bevel(m,x,.40+j*.70,z,W,.115,.69,T.wood,M.wood,.021);
 for(let i=0;i<=4;i++)bevel(m,x-W/2+i*W/4,1.81,z,.12,2.88,.70,T.wood,M.wood,.015);
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const X=x-W/2+(i+.5)*W/4,Y=.46+j*.70;
  if(rand()<.15)continue;
  for(let k=0;k<3+Math.floor(rand()*2);k++){
   const sx=.39+rand()*.19,sz=.26+rand()*.24;
   tablet(m,X+(rand()-.5)*.08,Y+.061+k*.11,z+(rand()-.5)*.13,sx,sz,.105,(rand()-.5)*.19,clayPalette[Math.floor(rand()*clayPalette.length)],0);
  }
  if(j>1&&i%2===0)tablet(m,X+.06,Y+.32,z+.25,.34,.46,.095,-.02,clayPalette[1],0,-1.33);
 }
}
function column(m,x,z,h){
 bevel(m,x,.14,z,.95,.28,.95,T.stone,M.plaster,.045);
 bevel(m,x,.34,z,.79,.16,.79,T.brick,M.plaster,.03);
 bevel(m,x,h/2,z,.61,h-.68,.61,T.wall,M.plaster,.025);
 for(const a of [-1,1])m.box(x+a*.29,h/2,z+.32,.045,h-.82,.045,T.stone,M.plaster);
 bevel(m,x,.90,z,.68,.82,.68,T.blue,M.blue,.022);
 for(const y of [.54,1.29,h-.49,h-.19])bevel(m,x,y,z,.73,.085,.73,T.gold,M.bronze,.013);
 bevel(m,x,h-.25,z,1.0,.22,1.0,T.stone,M.plaster,.037);
}
function portal(m,z){
 // Massive masonry piers, recessed arch and genuine open doorway.
 const X=.30,r=1.95,spring=3.33,th=.39,top=6.65;
 for(const a of [-1,1]){
  const px=X+a*(r+.42);
  bevel(m,px,1.72,z,.82,3.44,1.05,T.brick,M.plaster,.037);
  bevel(m,px,.21,z,.97,.42,1.21,T.stone,M.plaster,.04);
  bevel(m,px,1.01,z+.51,.63,1.15,.12,T.blue,M.blue,.014);
  for(const y of [.46,1.59,3.24])bevel(m,px,y,z+.57,.85,.10,.16,T.gold,M.bronze,.008);
  for(let j=0;j<5;j++)rosette(m,px,1.82+j*.265,z+.56,.084,T.gold,M.bronze,'wall',8);
  bevel(m,px,3.34,z,.91,.18,1.16,T.stone,M.plaster,.019);
  // Dark wood doors remain open against the side walls.
  m.box(px+a*.40,2.20,z-.74,.12,4.18,1.63,T.wood,M.wood);
  for(const h of [.64,2.17,3.65])m.box(px+a*.48,h,z-.72,.07,.12,1.49,T.gold,M.bronze);
 }
 for(let i=0;i<25;i++){
  const a=PI*i/25+.006,b=PI*(i+1)/25-.006;
  const P=(rr,A,zz)=>[X+rr*Math.cos(A),spring+rr*Math.sin(A),z+zz];
  const q=[P(r,a,.56),P(r,b,.56),P(r+th,b,.56),P(r+th,a,.56),P(r,a,-.56),P(r,b,-.56),P(r+th,b,-.56),P(r+th,a,-.56)];
  for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]])m.quad(...f.map(k=>q[k]),tone(T.stone,.91+.12*rand()),M.plaster);
  // A second, inset band provides an architectural shadow line.
  m.quad(P(r+th+.09,a,.51),P(r+th+.09,b,.51),P(r+th+.16,b,.51),P(r+th+.16,a,.51),T.blue,M.blue);
  // Masonry fills the spandrel only above the curved opening.
  const aa=PI*i/25,bb=PI*(i+1)/25;
  m.quad(P(r+th+.087,aa,.46),P(r+th+.087,bb,.46),[X+(r+th+.087)*Math.cos(bb),top,z+.46],[X+(r+th+.087)*Math.cos(aa),top,z+.46],T.wall,M.plaster);
  m.quad(P(r+th+.14,aa,.54),P(r+th+.14,bb,.54),P(r+th+.20,bb,.54),P(r+th+.20,aa,.54),tone(T.gold,.90+.10*rand()),M.bronze);
 }
 // Outer wall wings, stopping short of the actual opening.
 for(const a of [-1,1]){
  const edge=X+a*(r+.79),outer=a*7.15,w=Math.abs(outer-edge);
  // Close the narrow rectangular join between the masonry wings and
  // curved spandrel. It begins beyond the inner rim of the arch.
  const join=X+a*(r+th+.07);
  bevel(m,X+a*(r+th+.28),(spring+top)/2,z+.48,.40,top-spring,.20,T.stone,M.plaster,.022);
  m.box((join+edge)/2,(spring+top)/2,z,Math.abs(edge-join)+.025,top-spring,.92,T.wall,M.plaster);
  m.box((edge+outer)/2,top/2,z,w,top,.93,T.wall,M.plaster);
  m.box((edge+outer)/2,.94,z+.49,w,1.64,.13,T.blue,M.blue);
  m.box((edge+outer)/2,1.79,z+.58,w,.11,.15,T.gold,M.bronze);
 }
 bevel(m,0,6.34,z+.49,14.3,.24,.31,T.stone,M.plaster,.025);
 // Analogue of a glazed-brick rosette-and-border frieze; individually
 // modelled reliefs sit above the tablet archives, below the ceiling.
 for(const a of [-1,1]){
  const x=X+a*4.69;
  bevel(m,x,4.59,z+.49,3.35,.71,.14,T.darkBlue,M.blue,.02);
  for(const h of [4.23,4.96])bevel(m,x,h,z+.60,3.50,.09,.12,T.gold,M.bronze,.008);
  for(let i=0;i<7;i++)rosette(m,x+(i-3)*.48,4.59,z+.61,.16,T.gold,M.bronze,'wall',8);
  bevel(m,x,5.16,z+.48,3.55,.10,.20,T.stone,M.plaster,.013);
 }

}
function court(m){
 // The space beyond the doorway is real geometry, not a painted backdrop.
 const end=-19.7; m.box(0,-.08,-13.5,13.7,.16,13,T.stone,M.floor);
 m.box(0,3.7,end,13.7,7.4,.6,T.wall,M.plaster);
 m.box(0,2.82,end+.36,8.9,5.15,.17,T.blue,M.blue);
 for(const a of [-1,1]){
  m.box(a*6.8,3.72,-13.6,.45,7.44,12.2,T.wall,M.plaster);
  for(const z of [-11.1,-16.0,-18.8])column(m,a*4.52,z,6.95);
  for(const X of [a*3.22,a*4.10]){
   bevel(m,X,2.88,end+.5,.12,4.8,.15,T.gold,M.bronze,.01);
   for(let j=0;j<5;j++)rosette(m,X,1.06+j*.83,end+.6,.13,T.gold,M.bronze,'wall',8);
  }
 }
 for(let k=0;k<4;k++)bevel(m,.30,.125+k*.24,-18.08-k*.23,4.2-k*.47,.24,2.72-k*.40,T.stone,M.plaster,.04);
 const y=.98,z=-18.60,x=.30;
 // Rich, weathered panels and a small woven royal runner behind the portal.
 mat(m,.30,-14.1,2.65,5.15);
 for(const a of [-1,1]){
  const X=x+a*2.12;
  bevel(m,X,2.75,end+.57,.28,4.98,.24,T.gold,M.bronze,.027);
  for(const Z of [-15.75,-18.10]){
   const X=x+a*2.31;
   bevel(m,X,.19,Z,.66,.37,.66,T.stone,M.plaster,.035);
   oilLamp(m,X,.37,Z,1.19);
  }
 }
 for(let i=0;i<7;i++)rosette(m,x+(i-3)*.62,5.10,end+.53,.22,T.gold,M.bronze,'wall',12);
 
 bevel(m,x,y+.37,z,1.59,.67,1.24,T.wood,M.wood,.065);
 bevel(m,x,y+.76,z+.03,1.53,.17,1.15,rgb('8f4433'),M.cloth,.062);
 bevel(m,x,y+1.67,z-.48,1.60,1.94,.25,T.darkBlue,M.blue,.07);
 for(const a of [-1,1]){
  bevel(m,x+a*.82,y+1.73,z-.42,.15,2.04,.25,T.gold,M.bronze,.027);
  bevel(m,x+a*.75,y+1.15,z+.01,.19,.15,1.25,T.gold,M.bronze,.025);
  bevel(m,x+a*.75,y+.95,z+.49,.19,.43,.20,T.gold,M.bronze,.025);
 }
 bevel(m,x,y+2.66,z-.41,1.91,.20,.32,T.gold,M.bronze,.028);
 rosette(m,x,y+2.11,z-.325,.34,T.gold,M.bronze,'wall',12);
 for(const a of [-1,1]){
  for(let i=0;i<4;i++)rosette(m,x+a*.54,y+1.36+i*.32,z-.321,.10,T.gold,M.bronze,'wall',8);
  m.ellipsoid(x+a*.75,y+1.15,z+.59,.135,.13,.135,T.gold,M.bronze,-1,0,20,10);
  bevel(m,x+a*.59,y+.15,z+.43,.18,.31,.19,T.gold,M.bronze,.035);
 }
 bevel(m,x,y+.18,z+.86,1.15,.18,.54,T.wood,M.wood,.039);
 bevel(m,x,y+.27,z+.86,1.13,.08,.52,rgb('91513a'),M.cloth,.025);
 // Low raised panels and sun-warmed decorative glazed masonry.
 for(const zz of [-10.8,-14.0,-17.0]){
  for(const a of [-1,1]){m.box(a*6.53,.95,zz,.13,1.6,2.9,T.blue,M.blue);m.box(a*6.45,1.78,zz,.15,.095,2.96,T.gold,M.bronze)}
 }
}
export function buildScribalChamber(m){
 seed=70921;resetPalaceProps(11576);
 // Individual worn paving slabs, broad threshold and distinct reed mats.
 m.box(0,-.11,2,14.5,.20,20.5,T.mortar,M.floor);
 for(let j=0;j<26;j++)for(let i=0;i<16;i++){
  const x=-7.1+(i+.5)*.887,z=-8+(j+.5)*.79;
  m.box(x,.001-rand()*.012,z,.877,.035,.779,tone(T.sand,.96+.08*rand()),M.floor);
 }
 const h=6.6;
 m.box(-7.08,h/2,2,.34,h,20,T.wall,M.plaster);
 // Right-hand opening extends to the front of the chamber, admitting
 // angled light across the nearest workstations.
 m.box(7.08,1.15,2,.34,2.30,20,T.wall,M.plaster);
 m.box(7.08,6.29,2,.34,.62,20,T.wall,M.plaster);
 m.box(7.08,4.12,-3.38,.34,3.64,9.25,T.wall,M.plaster);
 m.box(7.08,4.12,11.25,.34,3.64,1.5,T.wall,M.plaster);
 bevel(m,6.95,2.36,5.5,.65,.20,9.95,T.stone,M.plaster,.03);
 bevel(m,6.96,5.92,5.5,.55,.20,9.95,T.stone,M.plaster,.02);
 for(const z of [1.30,5.10,9.2]){bevel(m,6.95,4.16,z,.37,3.53,.24,T.wood,M.wood,.025);bevel(m,6.94,2.49,z,.44,.14,.32,T.wood,M.wood,.018)}
 for(const a of [-1,1]){
  m.box(a*6.87,.91,2,.15,1.60,20,T.blue,M.blue);
  m.box(a*6.76,1.77,2,.14,.10,20,T.gold,M.bronze);
  m.box(a*6.78,.12,2,.32,.24,20,T.stone,M.plaster);
  for(const z of [-5.7,-.8,4.6,9.6])column(m,a*6.23,z,h-.13);
  // A continuous band of raised brickwork and rosettes ties together
  // the modest training room and the royal palace architecture.
  for(const z of [-3.29,1.88,7.1]){
   m.box(a*6.76,1.48,z,.145,.30,4.5,T.darkBlue,M.blue);
   for(let i=0;i<8;i++){
    const theta=i*.64,z0=z-2.0+i*.57;
    const P=(r,t,h)=>[a*(6.65-h),1.48+r*Math.sin(t),z0+r*Math.cos(t)];
    for(let k=0;k<8;k++){let t=k*TAU/8;m.tri(P(.035,t,.012),P(.11,t-.29,.022),P(.158,t,.006),T.gold,M.bronze);m.tri(P(.035,t,.012),P(.158,t,.006),P(.11,t+.29,.022),T.gold,M.bronze);}
   }
  }
 }
 portal(m,-7.68);court(m);
 shelves(m,-4.67,-6.84);shelves(m,5.05,-6.84);
 let start=m.v.length;station(m,2.40,2.00,true,0);rotateLast(m,start,2.40,2.00,-.16);
 start=m.v.length;station(m,-2.43,2.00,false,1);rotateLast(m,start,-2.43,2.00,.13);
 start=m.v.length;station(m,2.40,-2.32,false,2);rotateLast(m,start,2.40,-2.32,.09);
 start=m.v.length;station(m,-2.43,-2.32,false,3);rotateLast(m,start,-2.43,-2.32,-.10);
 // Additional empty workshop supplies, visible on the perimeter.
 for(const a of [-1,1])for(const z of [-5.6,.2]){
  const x=a*5.90;
  m.lathe(x,0,z,[[0,0],[.29,.02],[.36,.10],[.46,.39],[.47,.57],[.42,.76],[.30,.88],[.26,1.04],[.30,1.14],[.28,1.18],[.25,1.16],[.24,1.03],[.24,.91],[.30,.76]],clayPalette[a===1?0:3],M.clay,-1,52);
  for(const y of [.36,.66,.87,1.10])ring(m,x,y,z,y<.72?.448:y<1?.31:.28,.012,tone(T.clay,.78),M.clay,42);
 }
 for(const a of [-1,1]){
  const x=a*5.74,z=-4.45;
  oilLamp(m,x,2.45,z,.76);
  bevel(m,x,2.34,z,.53,.20,.51,T.stone,M.plaster,.024);
  m.box(x,1.99,z,.22,.65,.22,T.stone,M.plaster);
 }
 // Roof and cedar ceiling beams occlude the sky but not the directional
 // shadow pass from the physical window. Court has its own warm fill.
 m.banquetShadowCount=m.v.length/11;
 m.box(0,6.79,2.0,14.5,.42,20,T.end,M.wood);
 for(let j=0;j<12;j++){const z=-7.3+j*1.58;bevel(m,0,6.49,z,14.1,.35,.24,T.wood,M.wood,.035);}
 for(const a of [-1,1])bevel(m,a*5.09,6.38,2.0,.35,.38,19.7,T.wood,M.wood,.034);
 m.box(0,7.47,-13.6,14.2,.35,12.3,T.wood,M.wood);
}
