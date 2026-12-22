/* Daniel 2:34–35. Original geometry for the interactive dream sequence.
   Times are illustrative, not an interpretation of prophetic chronology. */
const PI=Math.PI,TAU=PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const rand=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v)};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const norm=a=>{const r=Math.hypot(...a)||1;return a.map(x=>x/r)};
const nh=(x,z)=>rand(x*91.73+z*171.11);
function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);
 return (nh(i,j)*(1-u)+nh(i+1,j)*u)*(1-v)+(nh(i,j+1)*(1-u)+nh(i+1,j+1)*u)*v;
}
function fbm(x,z){return noise(x,z)*.53+noise(x*2.13+7,z*2.13+4)*.27+noise(x*4.51-14,z*4.51+8)*.13+noise(x*9.2+21,z*9.2-9)*.07}
export const LENGTH=30,STONE_START=1.55,IMPACT=9.0,GROWTH_START=16.7,GROWTH_END=25.0,CHAPTERS=[0,5.2,10.5,18.2];
export const PHASES=['The image','The stone','The judgement','The kingdom'];
export function phaseAt(t){return t<STONE_START?0:t<IMPACT?1:t<GROWTH_START?2:3}
export function mountainGrowth(t){return t<GROWTH_START?0:.024+.976*Math.pow(smooth(GROWTH_START,GROWTH_END,t),.82)}
export function dawn(t){return smooth(GROWTH_START-.3,GROWTH_END-.1,t)}

// A single broad massif with subsidiary folds, sculpted gullies, escarpments
// and irregular ridge-lines. Not an architectural mound or a uniform cone.
function mountainHeight(x,z){
 const wx=x+(fbm(x*.065,z*.065)-.5)*7.2, wz=z+(fbm(x*.071+5,z*.071-5)-.5)*7.4;
 const main=Math.hypot((wx-5.5)/36,(wz+6.5)/29);
 const shoulder=Math.hypot((wx+13)/32,(wz+9)/27);
 const east=Math.hypot((wx-22)/27,(wz+12)/25);
 const west=Math.hypot((wx+24)/22,(wz+4)/21);
 const front=Math.hypot((wx-5)/23,(wz-13)/21);
 const core=(r,h,k)=>h*Math.pow(clamp(1-r),k);
 let peak=Math.max(core(main,39.1,.73),core(shoulder,30.3,.78),core(east,33.0,.84),core(west,15.3,1.13),core(front,13.4,1.25));
 const mass=smooth(0,8,peak);
 const a=Math.atan2(wz+4.5,wx-1.3),r=Math.hypot(wx-1.3,wz+4.5);
 // Eroded drainage channels down the slopes. Their scale and depth vary
 // continuously with the radial distance, not a repetitive stripe texture.
 const ridge=Math.pow(1-Math.abs(Math.sin(a*5.7+Math.sin(a*2.7+r*.09)*1.56+noise(wx*.17,wz*.17)*.69)),3.2);
 const ribs=Math.sin(wx*.28+wz*.15+noise(wx*.12,wz*.12)*2.9)*.78;
 const finer=(fbm(wx*.24,wz*.24)-.5)*4.1+(noise(wx*.68,wz*.68)-.5)*1.22;
 const gullies=mass*(ridge*(1.0+Math.min(3.4,peak*.10))*(.7+.65*noise(wx*.12,wz*.12)));
 const shear=noise(wx*.15+wz*.051,wz*.15)*2.1;
 const ledges=Math.pow(Math.max(0.,Math.sin(peak*.43+wx*.04+shear)),3.)*.60;
 let h=peak-gullies+(ribs+finer+ledges)*mass;
 // Geologic ledges cut across the larger slopes; the irregular variation
 // avoids evenly-spaced terraces. Retain smooth normal continuity in talus.
 const strata=Math.sin(h*1.9+wx*.09+wz*.07+noise(wx*.27,wz*.27)*.68);
 h+=mass*Math.pow(Math.max(strata,0),3)*.44;
 return Math.max(0,h);
}
export function buildKingdomMountain(m){
 const n=248,extent=63,step=extent*2/n;
 const grid=Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,j)=>{
  const x=-extent+i*step,z=-extent+j*step;return [x,mountainHeight(x,z),z];
 }));
 const normals=grid.map((row,i)=>row.map((p,j)=>{
  const xl=grid[Math.max(0,i-1)][j][1],xr=grid[Math.min(n,i+1)][j][1];
  const zl=row[Math.max(0,j-1)][1],zr=row[Math.min(n,j+1)][1];
  return norm([xl-xr,2*step,zl-zr]);
 }));
 function sample(x,z){
  const i=clamp((x+extent)/step,0,n-1.001),j=clamp((z+extent)/step,0,n-1.001),ix=Math.floor(i),iz=Math.floor(j),u=i-ix,v=j-iz;
  return (grid[ix][iz][1]*(1-u)+grid[ix+1][iz][1]*u)*(1-v)+(grid[ix][iz+1][1]*(1-u)+grid[ix+1][iz+1][1]*u)*v;
 }
 function occlusion(x,y,z){
  let horizon=0;
  for(let d=1.3;d<31;d*=1.33){horizon=Math.max(horizon,(sample(x-d*.91,z-d*.414)-y)/d);}
  return 1.-.46*smooth(.36,.79,horizon);
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
  if(Math.max(a[1],b[1],c[1],d[1])<.03)continue;
  const y=(a[1]+b[1]+c[1]+d[1])*.25,x=(a[0]+c[0])*.5,z=(a[2]+c[2])*.5;
  const mineral=noise(x*.145,z*.145),strata=noise(x*.055+y*.32,z*.12+y*.26);
  const lower=mix([.22,.23,.235],[.42,.36,.29],mineral);
  const upper=mix([.28,.27,.25],[.54,.45,.34],strata);
  const color=mix(lower,upper,smooth(4,24,y)).map(v=>v*occlusion(x,y,z));
  m.tri(a,c,b,color,52,-1,[normals[i][j],normals[i+1][j+1],normals[i+1][j]]);
  m.tri(a,d,c,color,52,-1,[normals[i][j],normals[i][j+1],normals[i+1][j+1]]);
 }
}
export function buildKingdomStone(m){
 // Angular contours at the larger scale, continuous rock normals at small
 // scales. A rock should not look like a collection of shading triangles.
 const rings=64,n=120;
 const p=(i,j)=>{
  const t=i/rings*PI-PI/2,a=j/n*TAU;
  const x=Math.cos(t)*Math.cos(a),y=Math.sin(t),z=Math.cos(t)*Math.sin(a);
  const broad=noise(x*2.1+4,z*2.1+y*1.1),cut=noise(x*4.7+2*y,z*4.1-y*2.1);
  const crater=Math.pow(Math.max(0.,1.-Math.abs(cut-.45)*7.5),2)*.12;
  const r=.86+(broad-.5)*.56-crater+(noise(z*9.7-9,y*9.2+x*3.9)-.5)*.10+(noise(x*17+y*3,z*15-y*7)-.5)*.038;
  return [x*1.17*r,Math.max(.075,y*.78*r+.73),z*.99*r];
 };
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const normals=(i,j)=>{
  const radial=norm([p(i,j)[0],(p(i,j)[1]-.73)*1.35,p(i,j)[2]*1.12]);
  if(i===0||i===rings)return radial;
  const da=sub(p(i,j+1),p(i,j-1)),dt=sub(p(i+1,j),p(i-1,j));
  let nn=norm(cross(dt,da));if(nn.reduce((v,a,k)=>v+a*radial[k],0)<0)nn=nn.map(x=>-x);
  return norm(mix(nn,radial,.14));
 };
 for(let i=0;i<rings;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,a=p(i,j),b=p(i,k),c=p(i+1,k),d=p(i+1,j);
  const col=mix([.34,.32,.29],[.53,.47,.40],noise(i*.19,j*.31));
  m.tri(a,c,b,col,51,-1,[normals(i,j),normals(i+1,k),normals(i,k)]);
  m.tri(a,d,c,col,51,-1,[normals(i,j),normals(i+1,j),normals(i+1,k)]);
 }
}
// One coherent centre and random seed for every triangle within a fracture
// cell. The intact mesh remains exactly as in Study 7 until the impact.
export function fractureMotion(vertices){
 const out=new Float32Array(vertices.length/11*4);
 for(let k=0;k<vertices.length;k+=33){
  const x=(vertices[k]+vertices[k+11]+vertices[k+22])/3;
  const y=(vertices[k+1]+vertices[k+12]+vertices[k+23])/3;
  const z=(vertices[k+2]+vertices[k+13]+vertices[k+24])/3;
  const s=.32,ix=Math.floor(x/s+.37*Math.sin(y*1.8)),iy=Math.floor(y/s),iz=Math.floor(z/s+.28*Math.sin(y*2.6));
  const a=(ix+.5-.37*Math.sin((iy+.5)*s*1.8))*s,b=(iy+.5)*s,c=(iz+.5-.28*Math.sin((iy+.5)*s*2.6))*s;
  const seed=rand(ix*29.3+iy*93.7+iz*73.2);
  const o=k/11*4;
  for(let v=0;v<3;v++){out[o+v*4]=a;out[o+v*4+1]=b;out[o+v*4+2]=c;out[o+v*4+3]=seed}
 }
 return out;
}
// Closed 3D fragments and smaller particles of all five metals, giving
// the cell fracture solid interiors and an increasingly fine cloud of chaff.
export function buildKingdomChaff(m){
 const motion=[],palette=[[.81,.60,.22],[.75,.77,.78],[.58,.32,.13],[.29,.32,.38],[.52,.34,.23]];
 for(let i=0;i<9700;i++){
  const ground=i>=7100,seed=rand(i*11.9+2),y=ground?.66+rand(i*.48)*.12:.85+rand(i*27.1+3)*9.1;
  const region=y>8.75?0:y>6.65?1:y>3.65?2:y>1.58?3:4;
  const radius=region===1?1.45:region===2?1.05:region===0?.7:.76;
  const theta=rand(i*41.1+7)*TAU,rad=Math.sqrt(rand(i+132))*radius;
  const x=Math.cos(theta)*rad+(ground?.84:0),z=Math.sin(theta)*rad*.65+(ground?.4:0);
  const size=i<860?.065+rand(i*44.6)*.23:ground?.006+Math.pow(rand(i*44.6),1.65)*.043:.009+Math.pow(rand(i*13.17),2)*.055;
  const center=[x,y,z],start=m.v.length,material=ground?55:i<860?54:53;
  const p=(a,b,c)=>[x+a*size,y+b*size,z+c*size];
  const points=[p(-.8,-.47,-.6),p(.82,-.5,-.3),p(.24,-.6,.84),p(-.32,.91,.05),p(.61,.20,.52)];
  const col=ground?mix([.52,.40,.29],[.26,.22,.19],seed):mix(palette[region],palette[region].map(v=>v*.64),rand(i*2.81)*.55);
  for(const f of [[0,1,2],[0,3,1],[0,2,3],[1,3,4],[1,4,2],[2,4,3]])m.tri(...f.map(k=>points[k]),col,material,-1);
  for(let j=start;j<m.v.length;j+=11)motion.push(...center,seed);
 }
 return new Float32Array(motion);
}

// Fragments have real, closed, irregular interiors. Every cell is bound to
// the exact motion centre and seed of the sculpt's surrounding surface.
export function buildFractureCores(m,vertices,motion){
 const cells=new Map(),out=[];
 for(let k=0;k<vertices.length;k+=33){
  const j=k/11*4,c=[motion[j],motion[j+1],motion[j+2]],seed=motion[j+3],key=c.join(',');
  let cell=cells.get(key);
  if(!cell){cell={c,seed,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],col:[vertices[k+6],vertices[k+7],vertices[k+8]],qty:0};cells.set(key,cell);}
  for(let v=0;v<3;v++)for(let a=0;a<3;a++){const x=vertices[k+v*11+a];cell.lo[a]=Math.min(cell.lo[a],x);cell.hi[a]=Math.max(cell.hi[a],x);}
  cell.qty++;
 }
 for(const cell of cells.values()){
  if(cell.qty<9)continue;
  const center=cell.lo.map((v,i)=>(v+cell.hi[i])*.5);
  const ext=cell.lo.map((v,i)=>Math.max(.028,(cell.hi[i]-v)*.47));
  const {c,seed}=cell,start=m.v.length,co=cell.col.map(x=>Math.max(.08,x*.71));
  const point=(x,y,z)=>[center[0]+x*ext[0],center[1]+y*ext[1],center[2]+z*ext[2]];
  const q=[point(-.94,-.68,-.7),point(.76,-.84,-.51),point(.82,.56,-.6),point(-.64,.87,-.41),
          point(-.61,-.67,.77),point(.91,-.45,.69),point(.51,.87,.61),point(-.72,.63,.91)];
  for(const f of [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]])m.tri(...f.map(i=>q[i]),co,56,-1);
  for(let j=start;j<m.v.length;j+=11)out.push(...c,seed);
 }
 return new Float32Array(out);
}

// Incandescent surface spall and brief collision sparks. These are tiny
// shards, not a second projectile. Each is deterministic in world space.
export function buildMeteorSparks(m){
 const motion=[];
 for(let i=0;i<270;i++){
  const seed=rand(i*79.31+19),a=rand(i*312.2)*TAU,d=rand(i*9.315),r=.1+rand(i*5.8)*1.4;
  const impact=i>=190,center=[Math.cos(a)*r,Math.sin(a)*r,d],size=.006+Math.pow(rand(i*1.37),2)*.024;
  const len=size*(2.+seed*5.),start=m.v.length,col=mix([.74,.19,.019],[1.,.59,.18],seed);
  // Slender closed shard with a bright centre and shadowed trailing facets.
  const q=[[0,0,-len],[size,0,0],[0,size,0],[-size,0,0],[0,-size,0],[0,0,len*.27]];
  for(const f of [[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]])m.tri(...f.map(j=>q[j]),col,impact?58:57,-1);
  for(let j=start;j<m.v.length;j+=11)motion.push(...center,seed);
 }
 return new Float32Array(motion);
}
