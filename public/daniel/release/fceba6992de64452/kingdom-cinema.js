/* Shot direction for Daniel 2:34–35. Deliberately illustrative, not a claim
   about the appearance, time or physics of the prophetic revelation. */
import { smooth, LENGTH, IMPACT, STONE_START, GROWTH_START, GROWTH_END, mountainGrowth } from './kingdom.js';
import { dreamGroundHeight } from './dream.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const mul=(a,s)=>a.map(x=>x*s);
const HIT=[1.08,1.40,.61],ENTRY=[43.0,55.0,-13.8];
// Long, accelerating atmospheric approach. The strike is at the feet,
// never the head or the torso. The trajectory is identical for camera,
// rock, light and wake. Unlike a ground projectile, it starts above the clouds.
function flight(q){
 q=clamp(q);const run=.34*q+.66*q*q;
 return [lerp(ENTRY[0],HIT[0],run),lerp(ENTRY[1],HIT[1],run)+3.3*Math.sin(Math.PI*run),lerp(ENTRY[2],HIT[2],run)];
}
export function stonePosition(t){
 if(t<IMPACT)return flight((t-STONE_START)/(IMPACT-STONE_START));
 const age=t-IMPACT,settle=smooth(0,.68,age),drift=smooth(GROWTH_START-.6,GROWTH_START+.2,t);
 const x=lerp(HIT[0],.56,settle)*(1-drift),z=lerp(HIT[2],.21,settle)*(1-drift);
 const contact=dreamGroundHeight(x,z)+.67;
 return [x,lerp(HIT[1],contact,settle)+Math.sin(Math.PI*settle)*.12,z];
}
export function meteorDirection(t){
 const q=clamp((t-STONE_START)/(IMPACT-STONE_START));
 return norm(sub(flight(q+.005),flight(q-.005)));
}
export function cinemaCamera(t,mobile){
 const m=mobile?1.12:1;
 let pos,target,fov,shot;
 if(t<3.75){
  // An epic low-angle silhouette with open space to the right for the
  // small incandescent point just entering the atmosphere.
  const q=smooth(0,3.75,t);
  pos=mix([-4.8,1.65,15.5*m],[-4.0,2.55,18.0*m],q);
  target=mix([.18,5.7,0],[2.85,9.7,-.6],q);
  fov=mobile?58:47;shot=0;
 }else if(t<8.03){
  // Track alongside and below the descending object: long-lens compressed
  // clouds, spinning pitted stone and a plume extending upwards behind it.
  const q=smooth(3.75,8.03,t),b=stonePosition(t),dir=meteorDirection(t);
  const offset=mix([-3.5,-1.75,10.0*m],[-5.3,1.25,10.7*m],q);
  pos=add(b,offset);target=add(b,mul(dir,-1.45));
  fov=mobile?63:48;shot=1;
 }else if(t<IMPACT+.86){
  // Establish where the stone is going. One sustained ground-level shot
  // frames both the rapidly growing rock and the feet; the cut comes only
  // after contact. A small camera recoil conveys mass without hiding the hit.
  const q=smooth(8.03,IMPACT+.86,t);
  pos=mix([8.4,3.7,15.0*m],[4.7,2.05,10.1*m],q);
  target=mix([mobile?3.35:4.4,6.3,-.5],[.65,2.95,.15],q);
  const age=t-IMPACT;
  if(age>0){const s=Math.exp(-age*4.1);pos[0]+=Math.sin(age*49)*.22*s;pos[1]+=Math.sin(age*41)*.15*s;target[1]+=Math.sin(age*30)*.095*s;}
  fov=mobile?70:56;shot=2;
 }else if(t<14.05){
  // Hold on the full statue as the shock travels upward and the fragments
  // disintegrate. Pull back as the expanding pressure wave rolls past.
  const q=smooth(IMPACT+.86,14.05,t);
  pos=mix([-5.1,2.65,19.1*m],[-9.3,4.5,25.4*m],q);
  target=mix([-.8,5.55,0],[-4.8,3.6,-.35],q);
  fov=mobile?61:51;shot=3;
 }else if(t<GROWTH_START){
  // The wind strips the last chaff from the earth, revealing the stone alone.
  const q=smooth(14.05,GROWTH_START,t);
  pos=mix([3.9,1.55,8.5*m],[2.75,1.48,5.7*m],q);
  target=mix([-1,.95,.1],[.32,1.03,.2],q);
  fov=mobile?56:47;shot=4;
 }else{
  const g=mountainGrowth(t),q=smooth(GROWTH_START,GROWTH_END,t),d=Math.pow(g,.80);
  pos=[lerp(2.75,-32,d),lerp(1.48,17.5,d),lerp(5.7,mobile?92:74,d)];
  target=[lerp(.32,0,d),lerp(1.03,15.4,d),lerp(.2,-3,d)];
  const drift=smooth(GROWTH_END,LENGTH,t);
  pos[0]-=drift*2.7;pos[1]+=drift*1.6;pos[2]+=drift*3;
  fov=lerp(mobile?56:47,mobile?60:46,q);shot=5;
 }
 return {pos,target,fov,shot};
}
export function cinemaGrade(t){
 const skyBreak=smooth(GROWTH_START,GROWTH_END-.25,t);
 const matte=smooth(GROWTH_START+3.75,GROWTH_START+6.0,t);
 const veil=.99*smooth(GROWTH_START+2.55,GROWTH_START+4.75,t)*(1-smooth(GROWTH_START+4.75,GROWTH_START+7.0,t));
 const impact=.33*smooth(IMPACT-.035,IMPACT+.07,t)*(1-smooth(IMPACT+.07,IMPACT+.55,t));
 const intro=1-smooth(0,.62,t);
 const drift=smooth(GROWTH_START+4.5,LENGTH,t);
 return {matte,veil,impact,intro,drift,skyBreak};
}
