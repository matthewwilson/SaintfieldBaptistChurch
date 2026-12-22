// biome-ignore-all lint/correctness/useHookAtTopLevel: WebGLRenderingContext.useProgram is not a React hook.
// biome-ignore-all lint/suspicious/useIterableCallbackReturn: Renderer callbacks intentionally return WebGL buffer values.
/* Daniel – interactive, dependency-free WebGL exhibition.
   All environments are original procedural 3D illustrations. No source PDF imagery. */

import { buildBabylonGate } from './babylon.js';
import { buildRoyalBanquet } from './banquet.js';
import { mountDeviceTilt } from './device-tilt.js';
import { buildDreamLandscape, buildDreamSky } from './dream.js';
import { buildNightDwelling } from './night.js';
import { buildRoyalProvisions } from './provisions.js';
import { buildScribalChamber } from './scribal.js';
import { buildRoyalAudience } from './throne.js';

const PI = Math.PI,
  TAU = PI * 2;
const rnd = (n) => {
  const f = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return f - Math.floor(f);
};
const add = (a, b) => a.map((v, i) => v + b[i]),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (t) => t * t * (3 - 2 * t);
const col = (h) => [
  parseInt(h.slice(0, 2), 16) / 255,
  parseInt(h.slice(2, 4), 16) / 255,
  parseInt(h.slice(4, 6), 16) / 255,
];
const defaultStone = col('c3a67c');
let statueHeroData = null,
  statueHeroPromise = null,
  gateGeometry = null;
async function requestStatueHero() {
  if (statueHeroData) return statueHeroData;
  if (!statueHeroPromise)
    statueHeroPromise = (async () => {
      const r = await fetch('/daniel/assets/statue-hero.bin.gz?v=7');
      if (!r.ok) throw Error('Detailed model unavailable');
      // Some production hosts attach Content-Encoding: gzip to .gz files,
      // in which case fetch has already decoded the response.
      let bytes = await r.arrayBuffer();
      const header = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
      if (header[0] === 0x1f && header[1] === 0x8b) {
        if (typeof DecompressionStream === 'undefined') throw Error('Compressed mesh not supported');
        bytes = await new Response(
          new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
        ).arrayBuffer();
      }
      const view = new DataView(bytes);
      if (view.getUint32(0, false) !== 0x44414e33) throw Error('Invalid statue mesh');
      const num = view.getUint32(4, true);
      if (bytes.byteLength !== 8 + num * 16 || num > 1800000) throw Error('Invalid statue geometry');
      const data = new Float32Array(num * 11);
      for (let i = 0, j = 0, o = 8; i < num; i++, o += 16) {
        data[j++] = view.getInt16(o, true) / 1000;
        data[j++] = view.getInt16(o + 2, true) / 1000 + 0.66;
        data[j++] = view.getInt16(o + 4, true) / 1000;
        data[j++] = view.getInt16(o + 6, true) / 32767;
        data[j++] = view.getInt16(o + 8, true) / 32767;
        data[j++] = view.getInt16(o + 10, true) / 32767;
        data[j++] = view.getUint8(o + 12) / 255;
        data[j++] = view.getUint8(o + 13) / 255;
        data[j++] = view.getUint8(o + 14) / 255;
        const m = view.getUint8(o + 15);
        data[j++] = m >> 4;
        data[j++] = m & 15;
      }
      statueHeroData = data;
      return data;
    })().catch((err) => {
      statueHeroPromise = null;
      throw err;
    });
  return statueHeroPromise;
}
class Mesh {
  constructor() {
    this.v = [];
  }
  tri(a, b, c, color, mat = 0, part = -1, ns) {
    const n = norm(cross(sub(b, a), sub(c, a)));
    [a, b, c].forEach((p, i) => this.v.push(...p, ...(ns ? ns[i] : n), ...color, mat, part));
  }
  quad(a, b, c, d, color, mat = 0, part = -1) {
    this.tri(a, b, c, color, mat, part);
    this.tri(a, c, d, color, mat, part);
  }
  box(x, y, z, w, h, d, color = defaultStone, mat = 0, part = -1, ry = 0) {
    const c = Math.cos(ry),
      s = Math.sin(ry);
    const p = (a, b, k) => [x + a * c + k * s, y + b, z - a * s + k * c];
    const v = [
      p(-w / 2, -h / 2, -d / 2),
      p(w / 2, -h / 2, -d / 2),
      p(w / 2, h / 2, -d / 2),
      p(-w / 2, h / 2, -d / 2),
      p(-w / 2, -h / 2, d / 2),
      p(w / 2, -h / 2, d / 2),
      p(w / 2, h / 2, d / 2),
      p(-w / 2, h / 2, d / 2),
    ];
    [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
      [3, 7, 6, 2],
      [0, 1, 5, 4],
    ].forEach((f) => this.quad(...f.map((i) => v[i]), color, mat, part));
  }
  // Lathed vessels, columns, armour and capitals.
  lathe(x, y, z, profile, color, mat = 0, part = -1, n = 24, ratio = 1) {
    const pt = (r, h, a) => [x + r * Math.cos(a), y + h, z + r * ratio * Math.sin(a)];
    for (let k = 0; k < profile.length - 1; k++) {
      const [r, h] = profile[k],
        [r2, h2] = profile[k + 1],
        dh = h2 - h,
        dr = r2 - r;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU,
          b = ((j + 1) / n) * TAU;
        const q = [pt(r, h, a), pt(r, h, b), pt(r2, h2, b), pt(r2, h2, a)];
        const na = norm([dh * Math.cos(a), -dr, (dh * Math.sin(a)) / ratio]),
          nb = norm([dh * Math.cos(b), -dr, (dh * Math.sin(b)) / ratio]);
        this.tri(q[0], q[2], q[1], color, mat, part, [na, nb, nb]);
        this.tri(q[0], q[3], q[2], color, mat, part, [na, na, nb]);
      }
    }
  }
  ellipsoid(x, y, z, rx, ry, rz, color, mat = 0, part = -1, rot = 0, n = 20, m = 12) {
    const c = Math.cos(rot),
      s = Math.sin(rot);
    const point = (a, b) => {
      const p = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
      const q = [p[0] * rx, p[1] * ry, p[2] * rz],
        nn = norm([p[0] / rx, p[1] / ry, p[2] / rz]);
      return [
        [x + q[0] * c - q[1] * s, y + q[0] * s + q[1] * c, z + q[2]],
        [nn[0] * c - nn[1] * s, nn[0] * s + nn[1] * c, nn[2]],
      ];
    };
    for (let j = 0; j < n; j++)
      for (let k = 0; k < m; k++) {
        const a = (j / n) * TAU,
          b = ((j + 1) / n) * TAU,
          u = (k / m) * PI - PI / 2,
          v = ((k + 1) / m) * PI - PI / 2;
        const q = [point(a, u), point(b, u), point(b, v), point(a, v)];
        this.tri(q[0][0], q[2][0], q[1][0], color, mat, part, [q[0][1], q[2][1], q[1][1]]);
        this.tri(q[0][0], q[3][0], q[2][0], color, mat, part, [q[0][1], q[3][1], q[2][1]]);
      }
  }
  taperBetween(a, b, ra, rb, color, mat = 0, part = -1, n = 12) {
    const d = norm(sub(b, a)),
      side = norm(cross(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])),
      up = cross(d, side);
    const ring = (p, r, t) => add(p, add(mul(side, Math.cos(t) * r), mul(up, Math.sin(t) * r)));
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU,
        s = ((i + 1) / n) * TAU;
      this.quad(ring(a, ra, t), ring(a, ra, s), ring(b, rb, s), ring(b, rb, t), color, mat, part);
      this.tri(a, ring(a, ra, s), ring(a, ra, t), color, mat, part);
      this.tri(b, ring(b, rb, t), ring(b, rb, s), color, mat, part);
    }
  }
}
const SCENES = [
  {
    build: buildBabylonGate,
    cam: [-4.35, 3.25, 24.6],
    target: [0.4, 6.0, -0.5],
    sky: ['#142638', '#bd8970', '#edc090'],
    fog: [0.43, 0.34, 0.275],
    sun: [0.62, 0.36, 0.7],
    light: [1, 0.8, 0.57],
    look: 'Ishtar Gate',
  },
  {
    build: buildRoyalBanquet,
    cam: [-3.1, 3.0, 8.85],
    target: [0.45, 2.0, -0.18],
    sky: ['#1d2431', '#a16c45', '#d1ab75'],
    fog: [0.22, 0.16, 0.125],
    sun: [-0.3, 0.54, 0.83],
    light: [1, 0.76, 0.52],
    look: 'Royal banquet hall',
  },
  {
    build: buildRoyalProvisions,
    cam: [2.08, 3.61, 6.88],
    target: [0.18, 1.89, -0.12],
    sky: ['#222937', '#b98e62', '#e3c297'],
    fog: [0.2, 0.155, 0.12],
    sun: [0.72, 0.43, 0.55],
    light: [1, 0.81, 0.6],
    look: 'Royal provisions',
  },
  {
    build: buildScribalChamber,
    cam: [2.01, 3.56, 6.47],
    target: [1.42, 1.94, 0.48],
    sky: ['#273646', '#b28b61', '#f4d39d'],
    fog: [0.205, 0.163, 0.126],
    sun: [0.75, 0.42, 0.51],
    light: [1, 0.85, 0.66],
    look: 'Palace library',
  },
  {
    build: buildNightDwelling,
    cam: [-1.13, 4.04, 8.13],
    target: [1.02, 1.94, -3.4],
    sky: ['#071225', '#20334d', '#43536a'],
    fog: [0.085, 0.126, 0.202],
    sun: [0.3, 0.23, -0.925],
    light: [0.63, 0.77, 1],
    look: 'Babylon at night',
  },
  {
    build: buildRoyalAudience,
    cam: [-2.85, 2.65, 3.15],
    target: [0.2, 3.25, -8.02],
    sky: ['#283341', '#a68b6a', '#d9c097'],
    fog: [0.135, 0.105, 0.085],
    sun: [0.76, 0.47, 0.45],
    light: [1, 0.82, 0.6],
    look: 'Royal audience chamber',
  },
  {
    build: buildDreamLandscape,
    cam: [-3.0, 1.95, 14.1],
    target: [0, 5.62, 0],
    sky: ['#081425', '#364457', '#8e7466'],
    fog: [0.25, 0.285, 0.335],
    sun: [-0.73, 0.69, 0.48],
    light: [1, 0.84, 0.65],
    look: 'Nebuchadnezzar’s dream',
  },
];
const isolated = {
  ...SCENES[6],
  cam: [-0.72, 3.15, 15.15],
  target: [0, 5.42, 0],
  look: 'The image',
};
function matMul(a, b) {
  const r = new Float32Array(16);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k];
  return r;
}
function view(eye, target) {
  const f = norm(sub(eye, target)),
    r = norm(cross([0, 1, 0], f)),
    u = cross(f, r);
  return new Float32Array([
    r[0],
    u[0],
    f[0],
    0,
    r[1],
    u[1],
    f[1],
    0,
    r[2],
    u[2],
    f[2],
    0,
    -dot(r, eye),
    -dot(u, eye),
    -dot(f, eye),
    1,
  ]);
}
function perspective(fov, aspect, near, far, shiftX = 0, shiftY = 0) {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([
    f / aspect,
    0,
    0,
    0,
    0,
    f,
    0,
    0,
    -shiftX,
    -shiftY,
    (far + near) / (near - far),
    -1,
    0,
    0,
    (2 * far * near) / (near - far),
    0,
  ]);
}
function ortho(l, r, b, t, n, f) {
  return new Float32Array([
    2 / (r - l),
    0,
    0,
    0,
    0,
    2 / (t - b),
    0,
    0,
    0,
    0,
    -2 / (f - n),
    0,
    -(r + l) / (r - l),
    -(t + b) / (t - b),
    -(f + n) / (f - n),
    1,
  ]);
}
function project(m, p) {
  const v = [...p, 1],
    out = [];
  for (let j = 0; j < 4; j++) out[j] = v.reduce((s, x, i) => s + x * m[i * 4 + j], 0);
  return [out[0] / out[3], out[1] / out[3], out[2] / out[3]];
}
const VS = `
attribute vec3 aPosition,aNormal,aColour;attribute float aMat,aPart;
uniform mat4 uVP,uLightVP;uniform float uTime,uNight,uThrone;
varying vec3 vPos,vNormal,vColour,vOriginal;varying float vMat,vPart;varying vec4 vShadow;
void main(){vec3 p=aPosition,n=aNormal;
if((uNight+uThrone)>.5&&abs(aMat-8.)<.4){p.x+=sin(uTime*7.1+p.y*32.+p.z*5.)*.013;p.z+=cos(uTime*5.9+p.y*23.)*.007;if(uThrone>.5&&aPart>=0.){p.x+=sin(uTime*8.2+p.z*14.)*.045*aPart;p.y+=sin(uTime*6.8+p.x*10.+p.z*9.)*.07*aPart;}}if(uNight>.5&&abs(aMat-39.)<.4){float bend=.013+.006*max(p.y,0.);p.x+=sin(uTime*.85+p.z*.14+p.y*.37)*bend;p.z+=cos(uTime*.63+p.x*.21)*bend*.51;}vPos=p;vNormal=n;vOriginal=aPosition;vColour=aColour;vMat=aMat;vPart=aPart;vShadow=uLightVP*vec4(p,1.);gl_Position=uVP*vec4(p,1.);}
`;
const FS = `
precision highp float;
varying vec3 vPos,vNormal,vColour,vOriginal;varying float vMat,vPart;varying vec4 vShadow;
uniform vec3 uEye,uSun,uLight,uFog;uniform float uTime,uSelected,uShadowEnabled,uNight;
uniform sampler2D uShadow,uEnv;
uniform float uHero,uEnvReady,uBanquet,uProvisions,uScribal,uThrone,uDream;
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
 return dark;
}
vec3 dreamFog(vec3 p,vec3 colour,float hero){
 vec3 d=p-uEye;float dist=length(d);vec3 ray=normalize(d);
 // Height-based aerial perspective, with an irregular bank of low mist.
 float layer=exp(-max(0.,(p.y+uEye.y)*.5)*.23);
 float bank=.55+.45*noise(p*vec3(.081,.18,.081));
 float haze=1.-exp(-dist*(.0055+.033*layer*bank)*(1.-hero*.54));
 vec3 fog=mix(uFog,dreamSky(vec3(ray.x,max(.018,ray.y),ray.z)) , .46);
 vec3 graded=mix(colour,fog,clamp(haze,0.,hero>.5?.13:.94));
 return graded;
}
vec3 dreamSurface(vec3 N,vec3 V,vec3 L){
 vec3 p=vPos;float depth=length(uEye-p);
 if(vMat>49.5&&vMat<50.5)return dreamSky(-V);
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
 vec3 q=p*37.;float g=noise(q);
 vec3 bump=vec3(noise(q+vec3(.21,0,0)),noise(q+vec3(0,.21,0)),noise(q+vec3(0,0,.21)))-g;
 N=normalize(N+(bump-N*dot(bump,N))*(.42+.16*stone)*nearView);
 float sh=mix(shadow(),1.,smoothstep(9.,17.,length(p.xz)));
 float nl=max(dot(N,L),0.),nv=max(dot(N,V),0.);
 float ao=exp(-pow(p.x/1.45,4.)-pow(p.z/.76,4.))*(1.-smoothstep(.64,.94,p.y));
 vec3 radiance=base*(vec3(.18,.27,.43)*(.62+.38*max(N.y,0.))+vec3(.79,.53,.30)*nl*sh);
 radiance*=1.-ao*.68;
 vec3 R=reflect(-V,N);
 float rim=pow(1.-nv,4.);
 radiance+=vec3(.039,.055,.083)*rim*(.12+.44*stone)*(.67+.33*detail);
 radiance+=vec3(.09,.067,.043)*pow(max(dot(R,L),0.),11.)*.25*sh;
 vec3 shade=pow(aces(radiance*1.24),vec3(1./2.2));
 return dreamFog(p,shade,0.);
}

void main(){
 vec3 n=normalize(vNormal),V=normalize(uEye-vPos),L=normalize(uSun);
 if(!gl_FrontFacing)n=-n;
 if(vPart>=0.&&uHero>.5){
  vec3 shade=statueSurface(n,V,L,vPart,vColour);
  float dist=length(uEye-vPos);float haze=1.-exp(-pow(dist*.0062,1.7));
  gl_FragColor=vec4(uDream>.5?dreamFog(vPos,shade,1.):mix(shade,uFog,haze),1.);return;
 }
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
const SHADOW_VS = `attribute vec3 aPosition;uniform mat4 uLightVP;void main(){gl_Position=uLightVP*vec4(aPosition,1.);}`;
const SHADOW_FS = `precision mediump float;void main(){float d=gl_FragCoord.z;vec2 enc=fract(vec2(1.,255.)*d);enc.x-=enc.y/255.;gl_FragColor=vec4(enc,0.,1.);}`;
function program(gl, vs, fs) {
  const mk = (type, source) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw Error(log);
    }
    return sh;
  };
  const p = gl.createProgram(),
    v = mk(gl.VERTEX_SHADER, vs),
    f = mk(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  return p;
}
export function mountWorld(host, index, mode = 'journey') {
  if (!host) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'world-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const sky = document.createElement('div');
  sky.className = 'world-sky';
  const wrap = document.createElement('div');
  wrap.className = 'world-layer';
  wrap.append(sky, canvas);
  const dust = document.createElement('div');
  dust.className = 'world-dust';
  dust.setAttribute('aria-hidden', 'true');
  dust.innerHTML = Array.from(
    { length: 18 },
    (_, i) =>
      '<i style="--x:' +
      (8 + rnd(i + 70) * 90) +
      '%;--y:' +
      (8 + rnd(i + 17) * 80) +
      '%;--s:' +
      (1 + rnd(i + 91) * 2) +
      'px;--delay:-' +
      rnd(i + 30) * 16 +
      's;--speed:' +
      (13 + rnd(i + 20) * 14) +
      's"></i>',
  ).join('');
  wrap.append(dust);
  const modelStatus = document.createElement('div');
  modelStatus.className = 'world-model-status';
  modelStatus.setAttribute('role', 'status');
  const controls = document.createElement('div');
  controls.className = 'world-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', '3D scene instructions');
  controls.innerHTML =
    '<div class="world-mode-group"><span class="world-guide"><i></i><span>Drag to explore</span></span><button class="world-tilt-button" type="button" hidden aria-pressed="false">Enable tilt</button></div>';
  let gl, p, sp, buffer, shadowTex, shadowFbo, shadowDepth, shadowVP, envTex;
  try {
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) return null;
    p = program(gl, VS, FS);
    sp = program(gl, SHADOW_VS, SHADOW_FS);
    buffer = gl.createBuffer();
    shadowTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    shadowFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadowTex, 0);
    shadowDepth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, shadowDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1024, 1024);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, shadowDepth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Shadow framebuffer unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    envTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, envTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([90, 100, 113, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
  } catch (err) {
    console.warn('3D preview unavailable:', err.message);
    return null;
  }
  const U = Object.fromEntries(
    [
      'uVP',
      'uLightVP',
      'uEye',
      'uSun',
      'uLight',
      'uFog',
      'uTime',
      'uSelected',
      'uShadowEnabled',
      'uNight',
      'uShadow',
      'uHero',
      'uEnv',
      'uEnvReady',
      'uBanquet',
      'uProvisions',
      'uScribal',
      'uThrone',
      'uDream',
    ].map((n) => [n, gl.getUniformLocation(p, n)]),
  );
  const attr = [
    ['aPosition', 3, 0],
    ['aNormal', 3, 3],
    ['aColour', 3, 6],
    ['aMat', 1, 9],
    ['aPart', 1, 10],
  ].map(([n, size, off]) => [gl.getAttribLocation(p, n), size, off]);
  const shadowAttr = gl.getAttribLocation(sp, 'aPosition'),
    shadowU = gl.getUniformLocation(sp, 'uLightVP');
  let scene,
    count = 0,
    shadowCount = 0,
    opaqueCount = 0,
    heroActive = false,
    sceneGeneration = 0,
    angle = 0,
    elevation = 0,
    tiltAngle = 0,
    tiltElevation = 0,
    targetTiltAngle = 0,
    targetTiltElevation = 0,
    zoom = 1,
    targetAngle = 0,
    targetElevation = 0,
    targetZoom = 1,
    selected = -1,
    frame = 0,
    disposed = false,
    visible = true,
    redMotion = matchMedia('(prefers-reduced-motion: reduce)').matches,
    launch = 0,
    enter = 0,
    focusY = null,
    focusZoom = 1,
    focusAim = null,
    focusDistance = 1;
  let previous = 0,
    pointer = null,
    dirty = true,
    lastFrame = 0;
  let coords = [],
    envReady = false,
    envRequested = false,
    contextLost = false,
    hasAnimatedMaterials = false;
  function prepareEnvironment() {
    if (envRequested) return;
    envRequested = true;
    const skyImage = new Image();
    skyImage.onload = () => {
      if (disposed || contextLost) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, envTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skyImage);
      gl.activeTexture(gl.TEXTURE0);
      envReady = true;
      dirty = true;
      host.dataset.environment = 'sky';
    };
    skyImage.onerror = () => {
      envRequested = false;
    };
    skyImage.src = '/daniel/assets/sky-dusk.jpg';
  }
  const off = (el, type, fn, opts) => {
    el.addEventListener(type, fn, opts);
    return () => el.removeEventListener(type, fn, opts);
  };
  const handlers = [];
  const tiltButton = controls.querySelector('.world-tilt-button');
  handlers.push(
    mountDeviceTilt(tiltButton, (x, y) => {
      targetTiltAngle = x * 0.1;
      targetTiltElevation = -y * 0.065;
      dirty = true;
    }),
  );
  function shadow() {
    const centre = index === 6 ? [0, 5, 0] : index === 0 ? [0, 5, -3] : index === 5 ? [0, 4, -5] : [0, 2, -2],
      radius =
        index === 6
          ? 10
          : index === 1
            ? 10.2
            : index === 2
              ? 8.9
              : index === 3
                ? 13.5
                : index === 4
                  ? 12.7
                  : index === 5
                    ? 16
                    : index === 0
                      ? 35
                      : 22;
    shadowVP = matMul(
      ortho(-radius, radius, -radius, radius, 0.1, 100),
      view(add(centre, mul(norm(scene.sun), 45)), centre),
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.viewport(0, 0, 1024, 1024);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(sp);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(shadowAttr);
    gl.vertexAttribPointer(shadowAttr, 3, gl.FLOAT, false, 44, 0);
    gl.uniformMatrix4fv(shadowU, false, shadowVP);
    gl.drawArrays(gl.TRIANGLES, 0, shadowCount);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function uploadScene(hero = false) {
    const mesh = new Mesh();
    let geometry;
    heroActive = hero;
    if (index === 0 && gateGeometry) {
      geometry = gateGeometry;
    } else {
      scene.build(mesh);
      const dome = new Mesh();
      if (index === 6) buildDreamSky(dome);
      const solids = mesh.v.length + (hero ? statueHeroData.length : 0);
      geometry = new Float32Array(solids + dome.v.length);
      geometry.set(mesh.v);
      if (hero) geometry.set(statueHeroData, mesh.v.length);
      geometry.set(dome.v, solids);
      if (index === 6) mesh.dreamSolidCount = solids / 11;
      if (index === 0) gateGeometry = geometry;
    }
    // For this room alone, flames render additively over the opaque geometry.
    // Keep individual fire triangles out of the shadow map.
    count = geometry.length / 11;
    opaqueCount = mesh.dreamSolidCount || count;
    if (index === 5) {
      let fireFloats = 0;
      for (let k = 0; k < geometry.length; k += 33) if (Math.abs(geometry[k + 9] - 8) < 0.4) fireFloats += 33;
      const sorted = new Float32Array(geometry.length);
      let a = 0,
        b = geometry.length - fireFloats;
      opaqueCount = b / 11;
      for (let k = 0; k < geometry.length; k += 33) {
        const fire = Math.abs(geometry[k + 9] - 8) < 0.4;
        const offset = fire ? b : a;
        for (let j = 0; j < 33; j++) sorted[offset + j] = geometry[k + j];
        if (fire) b += 33;
        else a += 33;
      }
      geometry = sorted;
    }
    shadowCount = index === 5 || index === 6 ? opaqueCount : mesh.banquetShadowCount || count;
    heroActive = hero;
    hasAnimatedMaterials = false;
    if (index !== 6) {
      for (let k = 9; k < geometry.length; k += 11) {
        if (Math.abs(geometry[k] - 8) < 0.4) {
          hasAnimatedMaterials = true;
          break;
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
    shadow();
    dirty = true;
  }
  function loadScene(i, anim = true) {
    if (contextLost) return;
    if (host.dataset.hero === 'fallback') setFallback(false);
    index = i;
    scene = mode === 'statue' ? isolated : SCENES[i];
    const generation = ++sceneGeneration;
    delete host.dataset.firstFrame;
    const useHero = index === 6 && !!statueHeroData;
    delete host.dataset.heroRevision;
    if (index === 6) {
      prepareEnvironment();
      host.dataset.hero = useHero ? 'ready' : 'loading';
      modelStatus.textContent = useHero ? '' : 'Loading 3D statue…';
    } else {
      delete host.dataset.hero;
      modelStatus.textContent = '';
      if (index === 0) prepareEnvironment();
      // Fetch while approaching Study 7, so its exhibit can often open immediately.
      if (index === 5) requestStatueHero().catch(() => {});
    }
    // Before the final mesh is ready, draw only the dream landscape.
    // Never upload or display an earlier sculpt.
    uploadScene(useHero);
    if (index === 6 && !useHero) {
      requestStatueHero()
        .then(() => {
          if (disposed || contextLost || generation !== sceneGeneration || index !== 6) return;
          uploadScene(true);
          host.dataset.hero = 'ready';
          host.dataset.heroRevision = '7';
          modelStatus.textContent = '';
        })
        .catch((err) => {
          if (disposed || contextLost || generation !== sceneGeneration || index !== 6) return;
          host.dataset.hero = 'fallback';
          modelStatus.textContent = '';
          // A failed download leaves a deliberate illustrated view, not the retired prototype.
          setFallback(true);
          console.warn('Detailed statue unavailable; using illustrated view:', err.message);
        });
    } else if (useHero) {
      host.dataset.heroRevision = '7';
    }
    angle = targetAngle = 0;
    elevation = targetElevation = 0;
    zoom = targetZoom = 1;
    focusY = focusAim = null;
    focusZoom = focusDistance = 1;
    selected = mode === 'statue' ? 0 : -1;
    launch = anim && !redMotion ? performance.now() : 0;
    sky.dataset.scene = String(index);
    wrap.classList.toggle('dream-world', index === 6);
    const atmospheric = [0, 6].includes(index) && mode !== 'statue';
    if (index === 6) {
      sky.style.background =
        'linear-gradient(180deg,#061323d9,#1524378f 57%,#161c31c2),url(/daniel/assets/sky-dusk.jpg) center 54% / cover';
    } else if (atmospheric) {
      sky.style.background =
        'linear-gradient(180deg,#07122120,#8c755d36),url(/daniel/assets/sky-dusk.jpg) center 65% / cover';
    } else if (index === 2) {
      sky.style.background =
        'linear-gradient(180deg,#d7af7960,#a47f5460),url(/daniel/assets/sky-dusk.jpg) center 62% / cover';
    } else if (index === 4) {
      sky.style.background =
        'linear-gradient(180deg,#041027ac,#0d243a9c),url(/daniel/assets/sky-dusk.jpg) center 45% / cover';
    } else if (index === 5) {
      sky.style.background = 'radial-gradient(ellipse at 84% 23%,#fff1ba 0%,#e9b879 21%,#9c8b7a 53%,#485d71 91%)';
    } else
      sky.style.background =
        'radial-gradient(ellipse at 70% 45%,' +
        scene.sky[2] +
        '55,transparent 55%),linear-gradient(180deg,' +
        scene.sky[0] +
        ' 0%,' +
        scene.sky[1] +
        ' 72%,' +
        scene.sky[2] +
        ' 100%)';
    dirty = true;
    wrap.classList.add('world-reveal');
    setTimeout(() => wrap.classList.remove('world-reveal'), 720);
  }

  function resize() {
    const width = host.clientWidth,
      height = host.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, mode === 'statue' ? 1.5 : 1.35, Math.sqrt(1520000 / (width * height)));
    const w = Math.floor(width * dpr),
      h = Math.floor(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      dirty = true;
    }
  }
  function draw(time) {
    if (disposed) return;
    frame = requestAnimationFrame(draw);
    if (contextLost || !visible || document.hidden || host.classList.contains('world-illustrated')) return;
    // Avoid burning battery when a settled scene is not being manipulated.
    if (time - lastFrame < 33) return;
    lastFrame = time;
    resize();
    const dt = Math.min(0.05, (time - previous) / 1000 || 0.03);
    previous = time;
    const settling =
      Math.abs(angle - targetAngle) +
        Math.abs(elevation - targetElevation) +
        Math.abs(tiltAngle - targetTiltAngle) +
        Math.abs(tiltElevation - targetTiltElevation) +
        Math.abs(zoom - targetZoom) >
      0.0005;
    const focusMoving =
      mode === 'statue' &&
      (focusAim !== null
        ? focusY === null || Math.abs(focusAim - focusY) > 0.001 || Math.abs(focusZoom - focusDistance) > 0.001
        : focusY !== null);
    if (
      (redMotion || !hasAnimatedMaterials) &&
      !dirty &&
      !settling &&
      !focusMoving &&
      !enter &&
      (!launch || time - launch > 1300)
    )
      return;
    const smooth = redMotion ? 1 : Math.min(1, dt * 7);
    angle += (targetAngle - angle) * smooth;
    elevation += (targetElevation - elevation) * smooth;
    tiltAngle += (targetTiltAngle - tiltAngle) * smooth;
    tiltElevation += (targetTiltElevation - tiltElevation) * smooth;
    zoom += (targetZoom - zoom) * smooth;
    let target = scene.target.slice(),
      pos = scene.cam.slice();
    if (mode === 'statue') {
      if (focusAim !== null) {
        focusY = focusY ?? scene.target[1];
        focusY += (focusAim - focusY) * smooth;
        focusZoom += (focusDistance - focusZoom) * smooth;
      } else if (focusY !== null) {
        focusY += (scene.target[1] - focusY) * smooth;
        focusZoom += (1 - focusZoom) * smooth;
        if (Math.abs(focusY - scene.target[1]) < 0.01 && Math.abs(focusZoom - 1) < 0.01) focusY = null;
      }
    }
    const mobile = host.clientWidth < 640,
      aspect = canvas.width / Math.max(canvas.height, 1);
    if (mode === 'statue' && focusY !== null) {
      target[1] = focusY;
      const dir = norm([scene.cam[0] - scene.target[0], 0.09, scene.cam[2] - scene.target[2]]);
      const focused = add(target, mul(dir, 15.15 / focusZoom));
      focused[1] += 0.17;
      const blend = clamp((focusZoom - 1) * 1.6, 0, 1);
      pos = mix([scene.cam[0], scene.cam[1] + focusY - scene.target[1], scene.cam[2]], focused, blend);
    }
    if (mode !== 'statue' && mobile) {
      target[1] +=
        index === 0
          ? 0.65
          : index === 1
            ? 0.18
            : index === 2
              ? 0.13
              : index === 3
                ? 0.05
                : index === 4
                  ? 0.48
                  : index === 5
                    ? 0.32
                    : index === 6
                      ? -0.1
                      : 1.4;
      pos[1] +=
        index === 0
          ? 0.75
          : index === 1
            ? 0.68
            : index === 2
              ? 0.48
              : index === 3
                ? 0.48
                : index === 4
                  ? 0.4
                  : index === 5
                    ? 0.3
                    : index === 6
                      ? 0.05
                      : 1.1;
      pos[2] +=
        index === 0
          ? 4.0
          : index === 1
            ? 1.0
            : index === 2
              ? 2.42
              : index === 3
                ? 2.07
                : index === 4
                  ? 2.2
                  : index === 5
                    ? 1.9
                    : index === 6
                      ? 5.0
                      : 1;
    }
    const delta = sub(pos, target),
      radius = Math.hypot(delta[0], delta[2]) * zoom,
      viewAngle = angle + tiltAngle,
      viewElevation = elevation + tiltElevation,
      theta = Math.atan2(delta[0], delta[2]) + viewAngle;
    if ([0, 4, 6].includes(index) && mode !== 'statue')
      sky.style.backgroundPosition = 'center, ' + (50 + viewAngle * 8) + '% ' + (index === 4 ? 45 : 65) + '%';
    const t = launch ? clamp((time - launch) / 1300, 0, 1) : 1;
    const fly = 1 + (1 - ease(t)) * 0.23;
    let E = [
      target[0] + Math.sin(theta) * radius * fly,
      target[1] + delta[1] * zoom + viewElevation * Math.max(radius, 6),
      target[2] + Math.cos(theta) * radius * fly,
    ];
    if (index === 0) {
      E[0] = clamp(E[0], -8.45, 8.45);
      E[1] = clamp(E[1], 1.6, 13.8);
    }
    if (index === 2) {
      E[0] = clamp(E[0], -5.74, 5.74);
      E[1] = clamp(E[1], 1.9, 5.28);
      E[2] = Math.min(10.5, E[2]);
    }
    if (index === 3) {
      E[0] = clamp(E[0], -5.72, 5.72);
      E[1] = clamp(E[1], 1.95, 5.72);
      E[2] = Math.min(11.55, E[2]);
    }
    if (index === 4) {
      // Avoid moving through the canopy supports while zooming into the lamp.
      const near = 1 - ease(clamp((zoom - 0.59) / 0.39, 0, 1));
      E[0] = clamp(E[0], -5.65 + 3.62 * near, 6.36);
      E[1] = clamp(E[1], 2.3, 6.6);
      E[2] = clamp(E[2], 4.02, 8.25);
    }
    if (index === 5) {
      E[0] = clamp(E[0], -5.23, 5.23);
      E[1] = clamp(E[1], 1.8, 6.05);
      E[2] = clamp(E[2], -3.25, 11.5);
    }
    if (index === 6) E[1] = clamp(E[1], 1.08, 16.0);
    if (enter) {
      const v = ease(clamp((time - enter) / 1450, 0, 1));
      E = mix(E, [0, 2.9, -1.0], v);
      target = mix(target, [0, 3.6, -12], v);
    }
    const shift =
        mode === 'statue'
          ? 0
          : mobile
            ? 0.07
            : index === 1
              ? 0.29
              : index === 2
                ? 0.43
                : index === 3
                  ? 0.27
                  : index === 4
                    ? 0.31
                    : index === 5
                      ? 0.31
                      : index === 6
                        ? 0.35
                        : 0.37,
      shiftY =
        mode === 'statue'
          ? 0.065
          : mobile
            ? index === 0
              ? 0.36
              : index === 1
                ? 0.41
                : index === 2
                  ? 0.46
                  : index === 3
                    ? 0.46
                    : index === 4
                      ? 0.3
                      : index === 5
                        ? 0.43
                        : index === 6
                          ? 0.58
                          : 0.25
            : index === 6
              ? 0.105
              : 0.015;
    const VP = matMul(
      perspective(
        ((mode === 'statue'
          ? 48
          : mobile
            ? index === 0
              ? 66
              : index === 2
                ? 63
                : index === 3
                  ? 67
                  : index === 4
                    ? 80
                    : index === 5
                      ? 71
                      : index === 6
                        ? 63
                        : 59
            : index === 3
              ? 52
              : index === 4
                ? 58
                : index === 5
                  ? 50
                  : index === 6
                    ? 46
                    : 48) *
          PI) /
          180 +
          (index === 4 ? Math.max(0, zoom - 1) * 0.35 : 0),
        aspect,
        0.18,
        155,
        shift,
        shiftY,
      ),
      view(E, target),
    );
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    attr.forEach(([a, size, off]) => {
      if (a >= 0) {
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, size, gl.FLOAT, false, 44, off * 4);
      }
    });
    gl.uniformMatrix4fv(U.uVP, false, VP);
    gl.uniformMatrix4fv(U.uLightVP, false, shadowVP);
    gl.uniform3fv(U.uEye, E);
    gl.uniform3fv(U.uSun, norm(scene.sun));
    gl.uniform3fv(U.uLight, scene.light);
    gl.uniform3fv(U.uFog, scene.fog);
    gl.uniform1f(U.uTime, redMotion ? 0 : time / 1000);
    gl.uniform1f(U.uSelected, selected);
    gl.uniform1f(U.uShadowEnabled, 1);
    gl.uniform1f(U.uNight, index === 4 ? 1 : 0);
    gl.uniform1f(U.uHero, heroActive ? 1 : 0);
    gl.uniform1f(U.uBanquet, index === 1 ? 1 : 0);
    gl.uniform1f(U.uProvisions, index === 2 ? 1 : 0);
    gl.uniform1f(U.uScribal, index === 3 ? 1 : 0);
    gl.uniform1f(U.uThrone, index === 5 ? 1 : 0);
    gl.uniform1f(U.uDream, index === 6 ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, envTex);
    gl.uniform1i(U.uEnv, 1);
    gl.uniform1f(U.uEnvReady, envReady ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(U.uShadow, 0);
    gl.drawArrays(gl.TRIANGLES, 0, opaqueCount);
    if (index === 6 && opaqueCount < count) {
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES, opaqueCount, count - opaqueCount);
      gl.depthMask(true);
    }
    if (index === 5 && opaqueCount < count) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES, opaqueCount, count - opaqueCount);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if (host.dataset.firstFrame !== 'ready') {
      host.dataset.firstFrame = 'ready';
      host.dispatchEvent(new Event('daniel-world-frame'));
    }
    if (mode === 'statue' && heroActive) {
      const levels = [9.1, 7.36, 5.3, 2.25, 0.42];
      // Keep navigational markers on the edge of the sculpt rather than masking the face and surfaces.
      const widths = [0.6, 1.69, 1.13, 1.04, 1.04];
      coords = levels.map((y, i) => project(VP, [Math.cos(theta) * widths[i], 0.66 + y, -Math.sin(theta) * widths[i]]));
      host.querySelectorAll('.statue-point').forEach((b, i) => {
        const pos = coords[i];
        if (!pos) return;
        const x = (pos[0] * 0.5 + 0.5) * host.clientWidth,
          y = (0.5 - pos[1] * 0.5) * host.clientHeight;
        const marker = clamp(x + 36, 26, host.clientWidth - 26);
        const outside = x > host.clientWidth - 49 || y < 57 || y > host.clientHeight - 66 || x < 0;
        b.style.left = marker + 'px';
        b.style.top = clamp(y, 26, host.clientHeight - 26) + 'px';
        b.style.setProperty('--leader', clamp(marker - x - 13, 0, 36) + 'px');
        b.classList.toggle('point-outside', outside);
        b.tabIndex = outside ? -1 : 0;
      });
    }
    dirty = settling || focusMoving || t < 1 || !!enter;
  }
  const maxAngle = mode === 'statue' ? PI * 4 : 1.0;
  function rotate(by) {
    targetAngle =
      mode === 'statue'
        ? targetAngle + by
        : clamp(
            targetAngle + by,
            index === 0
              ? -0.4
              : index === 1
                ? -0.55
                : index === 2
                  ? -1.11
                  : index === 3
                    ? -0.92
                    : index === 4
                      ? -0.48
                      : index === 5
                        ? -0.42
                        : -maxAngle,
            index === 0
              ? 0.6
              : index === 1
                ? 0.9
                : index === 2
                  ? 0.45
                  : index === 3
                    ? 0.72
                    : index === 4
                      ? 0.65
                      : index === 5
                        ? 0.81
                        : maxAngle,
          );
    dirty = true;
  }
  function setFallback(yes) {
    host.classList.toggle('world-illustrated', yes);
    host.dataset.rendering = yes ? 'illustrated' : 'webgl';
    if (yes && host.dataset.firstFrame !== 'ready') {
      host.dataset.firstFrame = 'ready';
      host.dispatchEvent(new Event('daniel-world-frame'));
    }
    controls.inert = yes;
    controls.hidden = yes;
    if (yes) {
      if (mode === 'statue')
        host.querySelectorAll('.statue-point').forEach((btn) => {
          btn.style.left = '50%';
          btn.style.top = 'var(--y)';
          btn.classList.remove('point-outside');
          btn.tabIndex = 0;
        });
    } else dirty = true;
  }
  handlers.push(
    off(canvas, 'webglcontextlost', () => {
      if (disposed) return;
      contextLost = true;
      setFallback(true);
    }),
  );
  handlers.push(
    off(document, 'visibilitychange', () => {
      if (!document.hidden) dirty = true;
    }),
  );
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  handlers.push(
    off(reduced, 'change', (e) => {
      redMotion = e.matches;
      if (redMotion) {
        launch = 0;
        enter = 0;
      }
      dirty = true;
    }),
  );
  handlers.push(
    off(host, 'pointerdown', (e) => {
      if (
        host.classList.contains('world-illustrated') ||
        e.target.closest('button,a,input,select,.journey-copy,.portal-inner')
      )
        return;
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      host.setPointerCapture(e.pointerId);
      host.classList.add('world-dragging');
    }),
  );
  handlers.push(
    off(host, 'pointermove', (e) => {
      if (!pointer || e.pointerId !== pointer.id) return;
      const dx = e.clientX - pointer.x,
        dy = e.clientY - pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      rotate(-dx * 0.007);
      targetElevation = clamp(targetElevation + dy * 0.003, -0.18, 0.5);
      dirty = true;
    }),
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    handlers.push(
      off(host, type, () => {
        pointer = null;
        host.classList.remove('world-dragging');
      }),
    );
  handlers.push(
    off(host, 'keydown', (e) => {
      if (e.target !== host) return;
      if (e.key === 'Home') {
        e.preventDefault();
        targetAngle = targetElevation = 0;
        targetZoom = 1;
        focusAim = null;
        focusDistance = 1;
        dirty = true;
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        targetZoom = clamp(targetZoom * 0.82, 0.54, 1.6);
        dirty = true;
      } else if (e.key === '-') {
        e.preventDefault();
        targetZoom = clamp(targetZoom * 1.2, 0.54, 1.6);
        dirty = true;
      }
    }),
  );
  const observer = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    dirty = true;
  });
  observer.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  host.prepend(wrap);
  host.append(modelStatus, controls);
  host.classList.add('world-ready', 'world-' + mode);
  host.dataset.rendering = 'webgl';
  loadScene(index);
  resize();
  frame = requestAnimationFrame(draw);
  return {
    change(i) {
      loadScene(i);
    },
    enter() {
      enter = performance.now();
      dirty = true;
    },
    selectMaterial(i, focus = false) {
      selected = i;
      if (focus) {
        focusAim = [9.33, 7.78, 5.66, 2.72, 1.58][i];
        focusDistance = i === 0 ? 2.85 : i === 1 ? 2.4 : i === 4 ? 3.05 : 2.1;
        targetZoom = 1;
        targetElevation = 0;
      }
      dirty = true;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      ro.disconnect();
      handlers.forEach((f) => f());
      gl.deleteBuffer(buffer);
      gl.deleteProgram(p);
      gl.deleteProgram(sp);
      gl.deleteTexture(shadowTex);
      gl.deleteTexture(envTex);
      gl.deleteFramebuffer(shadowFbo);
      gl.deleteRenderbuffer(shadowDepth);
      if (!contextLost) gl.getExtension('WEBGL_lose_context')?.loseContext();
      wrap.remove();
      modelStatus.remove();
      controls.remove();
      host.classList.remove('world-ready', 'world-' + mode);
    },
  };
}
