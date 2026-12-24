// A seeded landscape, shared by the journey and the study banner.
export function landscape() {
  let seed = 812;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noise = Uint8Array.from({ length: 256 * 256 }, () => random() * 256);
  const sample = (x: number, z: number) => noise[(x & 255) + 256 * (z & 255)] / 255;
  function n(x: number, z: number) {
    const i = Math.floor(x),
      j = Math.floor(z),
      u = x - i,
      v = z - j;
    return (
      (sample(i, j) * (1 - u) + sample(i + 1, j) * u) * (1 - v) +
      (sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u) * v
    );
  }
  function height(x: number, z: number) {
    const r = Math.hypot(x, z);
    const ridge = Math.max(
      0,
      16 - Math.hypot((x - 10) * 0.73, (z + 3) * 1.12),
      12 - Math.hypot(x - 3, z + 7),
      10 - Math.hypot(x - 18, z),
      7 - Math.hypot(x + 6, z + 9),
    );
    const range = Math.max(0, 1 - Math.abs(r - 44) / 15) * (4 + 10 * n(x * 0.13, z * 0.13) + 2 * n(x, z));
    const folds = n(x * 0.36 + z * 0.17, z * 0.19) + 0.45 * n(x * 0.8, z * 0.65) + 0.24 * n(x * 2, z * 2);
    const h = ridge * (0.74 + 0.32 * folds);
    return range + h + Math.min(1, h) * 0.42 * Math.sin(2.1 * h + 0.35 * x) + 0.45 * folds + 0.38 * n(x * 0.2, z * 0.2);
  }
  const vertices: number[] = [],
    indices: number[] = [];
  function vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, kind = 0) {
    const id = vertices.length / 7;
    vertices.push(x, y, z, nx, ny, nz, kind);
    return id;
  }
  // Concentrate samples around the main ridge and the camera's orbit.
  const axis = Array.from({ length: 211 }, (_, i) => {
    const t = (i - 105) / 105;
    return 37 * t + 38 * t ** 7;
  });
  for (const [j, z] of axis.entries())
    for (const [i, x] of axis.entries()) {
      const id = vertex(
        x,
        height(x, z),
        z,
        height(x - 0.18, z) - height(x + 0.18, z),
        0.36,
        height(x, z - 0.18) - height(x, z + 0.18),
      );
      if (i && j) indices.push(id - 212, id - 211, id, id - 212, id, id - 1);
    }
  // Broken stones and clumps of dry grass across the valley floor.
  for (let k = 0; k < 720; k++) {
    const a = (random() - 0.5) * 2.75,
      r = 12 + random() * 13;
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = height(x, z) - 0.08;
    if (y > 1.1) continue;
    if (k < 230) {
      const size = 0.1 + random() ** 4 * 1.22;
      const top = vertex(x, y + size * 0.75, z, 0, 1, 0, 1);
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < 7; i++) {
          const t = (i * 2 * Math.PI) / 7,
            dx = Math.cos(t),
            dz = Math.sin(t),
            w = size * (0.48 + random() * 0.3 + row * 0.42);
          const id = vertex(
            x + w * dx,
            y + size * (0.38 + random() * 0.28 - row * 1.45),
            z + w * dz * 0.8,
            dx,
            0.55 - row * 0.6,
            dz,
            1,
          );
          const next = i === 6 ? id - 6 : id + 1;
          if (row) indices.push(id, next, id - 7, next, next - 7, id - 7);
          else indices.push(top, id, next);
        }
    } else {
      const size = 0.12 + random() * 0.52;
      for (let i = 0; i < 10; i++) {
        const dx = random() - 0.5,
          dz = random() - 0.5;
        const id = vertex(x + dx * size, y, z + dz * size, 0, 0.2, 1, 2);
        vertex(x + (dx + 0.15) * size, y, z + (dz + 0.08) * size, 0, 0.2, 1, 2);
        vertex(x + dx * size * 1.8, y + size * (0.45 + random()), z + dz * size * 1.8, 0, 1, 0, 2);
        indices.push(id, id + 1, id + 2);
      }
    }
  }
  const sky = vertex(-1, -1, 0, 0, 1, 0, 3);
  vertex(3, -1, 0, 0, 1, 0, 3);
  vertex(-1, 3, 0, 0, 1, 0, 3);
  indices.push(sky, sky + 1, sky + 2);
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), noise };
}

export const VS = `
attribute vec3 aPosition,aNormal;
attribute float aKind;
uniform vec2 uView;
uniform float uZoom,uAspect;
varying vec3 world,normal,ray;
varying float kind;
void main(){
 float a=uView.x;
 vec3 radial=vec3(sin(a),0.,cos(a)),right=vec3(cos(a),0.,-sin(a));
 vec3 eye=radial*28.*uZoom+vec3(0.,3.1+uView.y*10.,0.);
 vec3 forward=normalize(vec3(0.,6.,0.)-eye),up=cross(right,forward);
 vec2 field=vec2(uAspect,1.)*max(.47,.69/uAspect);
 world=aPosition; normal=normalize(aNormal); kind=aKind;
 ray=world-eye;
 if(kind>2.5){
   ray=forward+right*field.x*world.x+up*field.y*world.y;
   gl_Position=vec4(world.xy,1.,1.);
 }else{
   float d=dot(ray,forward);
   gl_Position=vec4(vec2(dot(ray,right),dot(ray,up))/field,1.002*d-.24,d);
 }
}`;

export const FS = `
precision highp float;
uniform sampler2D uNoise;
uniform float uTime;
varying vec3 world,normal,ray;
varying float kind;
float noiseAt(vec2 p){return texture2D(uNoise,p/256.).r;}
float detail(vec2 p){
 return .5*noiseAt(p)+.26*noiseAt(p*2.13)+.15*noiseAt(p*4.31)+.09*noiseAt(p*9.33);
}
void main(){
 vec3 dir=normalize(ray), sun=normalize(vec3(-.66,.46,-1.));
 float glow=max(0.,dot(dir,sun));
 vec3 mist=mix(vec3(.61,.64,.69),vec3(1.,.72,.44),pow(glow,5.));
 vec3 col;
 if(kind>2.5){
   vec2 uv=dir.xz*3./max(.055,dir.y)+vec2(.017*uTime,0.);
   float clouds=smoothstep(.33,.68,detail(uv+detail(uv*.55)*2.));
   vec3 sky=mix(vec3(.13,.26,.42),vec3(.35,.39,.47)+vec3(.56,.32,.14)*pow(glow,9.),clouds);
   col=mix(mist,sky,smoothstep(-.04,.51,dir.y));
   col+=vec3(1.,.69,.33)*(pow(glow,52.)*.65+pow(glow,600.)+smoothstep(.9997,.99995,glow));
 }else{
   vec3 N=normalize(normal);
   vec2 uv=vec2(world.x+.54*world.z,world.y*2.1+.32*world.z-.14*world.x);
   float grain=detail(uv*6.);
   float bands=detail(uv*vec2(.7,4.)+grain*.6);
   float cliff=kind>.5?1.:smoothstep(.1,.6,1.-N.y+bands*.34+world.y*.026);
   vec3 stone=mix(vec3(.22,.19,.18),vec3(.74,.58,.43),bands);
   vec3 base=mix(vec3(.54,.39,.23),stone,cliff);
   if(kind>1.5)base=vec3(.44,.36,.12)*(.5+N.y);
   float light=max(0.,dot(N,normalize(vec3(-.94,.36,-.32)))+grain*.48-.24);
   col=base*(.5+grain)* (vec3(.29,.38,.54)+vec3(1.32,.98,.58)*light);
   float fog=1.-exp(-.009*length(ray)-.034*max(0.,length(ray)-38.));
   col=mix(col,mist,fog);
 }
 gl_FragColor=vec4(col,1.);
}`;
