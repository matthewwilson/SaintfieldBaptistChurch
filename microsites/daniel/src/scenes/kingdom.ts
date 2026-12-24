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
  // Offset the ridgelines at several scales so the faces break into gullies
  // while the summit and its two lower shoulders remain legible in silhouette.
  function height(x: number, z: number) {
    const r = Math.hypot(x, z);
    const range =
      Math.max(0, 1 - Math.abs(r - 49) / 19) * (3 + 10 * n(0.09 * x, 0.08 * z) + 3 * n(0.24 * x, 0.26 * z) + n(x, z));
    const plain = 0.28 * n(0.29 * x, 0.21 * z) + 0.083 * n(x, z) + 0.035 * n(3 * x, 3 * z);
    if (z > 14 || z < -30 || x < -34 || x > 36) return range + plain;
    const u = x + 2.4 * (n(x * 0.16, z * 0.17) - 0.5) + 0.7 * (n(x * 0.63, z * 0.58) - 0.5);
    const v = z + 1.8 * (n(x * 0.19 + 5, z * 0.23) - 0.5);
    function spur(cx: number, cz: number, h: number, slope: number, lean: number) {
      const dz = v - cz,
        dx = u - cx + lean * dz + Math.sin(dz * 0.84 + cx) * 0.58;
      return h - Math.abs(dx) * slope - Math.abs(dz) * (dz > 0 ? 1.24 : 0.92);
    }
    const massif = Math.max(
      0,
      spur(8, -4, 18.65, 1.58, 0.32),
      spur(6.2, -5.3, 16.85, 1.93, -0.2),
      spur(10.7, -6.2, 16.15, 1.56, 0.17),
      spur(1.2, -3.2, 10.1, 1.43, 0.17),
      spur(12, -5, 14.8, 1.07, -0.32),
      spur(3, -6, 12.6, 1.25, 0.7),
      spur(6.4, 1.2, 10.7, 1.65, 0.87),
      spur(8.9, 3.2, 7.8, 1.7, -0.12),
      spur(-3, -9, 9.7, 1.12, 0.53),
      spur(-10, -12, 7.8, 1, 0.2),
      spur(19, -8, 11, 0.84, -0.25),
      spur(14, 1, 8.3, 1.25, 0.35),
      spur(-19, -17, 6, 0.8, 0),
    );
    const foot = Math.max(0, 1 - Math.abs(z + 5) / 21) * Math.max(0, 1 - Math.abs(x - 6) / 29) * 3.1;
    const h = Math.max(foot, massif * 0.86 + foot * 0.39);
    const ledge = h + 0.19 * x - 0.13 * z;
    const erosion =
      1.4 * (n(u * 0.58, v * 0.26) - 0.5) + 0.75 * (n(x * 1.31, z * 0.81) - 0.5) + 0.36 * Math.sin(ledge * 2.6);
    // Narrow runoff channels follow the fall line between exposed spurs.
    const drainage = Math.abs(n(u * 1.12 + z * 0.19, v * 0.16) - 0.49);
    const cut = Math.max(0, 1 - drainage * 6) * Math.min(1, h * 0.12);
    return plain + range + Math.max(0, h + Math.min(1, h * 0.55) * erosion - cut * 0.95);
  }
  const vertices: number[] = [],
    indices: number[] = [];
  function vertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    kind = 0,
    light = 1,
    ambient = 1,
  ) {
    const id = vertices.length / 9;
    vertices.push(x, y, z, nx, ny, nz, kind, light, ambient);
    return id;
  }
  const width = 219;
  const axis = Array.from({ length: width }, (_, i) => {
    const t = i / 109 - 1;
    return 21 * t + 14 * t ** 5 + 40 * t ** 11;
  });
  const heights = axis.map((z) => axis.map((x) => height(x, z)));
  // Displace near-vertical rock laterally along inclined bedding planes.
  // An upper lip can extend past its supporting wall without folding the valley.
  const depth = heights.map((row, j) =>
    row.map((h, i) => {
      const bed = h - 0.21 * axis[i] + 0.09 * axis[j];
      const lip = 0.19 * Math.tanh(3 * Math.sin(bed * 2.32)) + 0.075 * Math.sin(bed * 5.7);
      return axis[j] + lip * Math.min(1, Math.max(0, (h - 2) * 0.35));
    }),
  );
  // Sweep the sun's horizon across the heightfield once. Interpolate between
  // adjacent rows to follow the oblique sun direction, even on the coarse rim.
  let horizon = heights.map((row) => row[0]);
  for (let i = 0; i < width; i++) {
    const left = Math.max(0, i - 1),
      right = Math.min(width - 1, i + 1);
    const step = axis[i] - axis[left];
    horizon = heights.map((row, j) => {
      const back = Math.max(0, j - 1),
        front = Math.min(width - 1, j + 1);
      const h = row[i];
      const cover =
        horizon[j] +
        ((horizon[back] - horizon[j]) * 0.46 * step) / Math.max(step, axis[j] - axis[back], 0.001) -
        step * 0.45;
      const light = Math.max(0, Math.min(1, 0.86 + (h - cover) * 1.55));
      // Estimate sky occlusion at two radii. Concave gullies retain less skylight.
      let occlusion = 0;
      for (const radius of [1, 4]) {
        const a = Math.max(0, i - radius),
          b = Math.min(width - 1, i + radius);
        const c = Math.max(0, j - radius),
          d = Math.min(width - 1, j + radius);
        const curvature =
          (row[a] + row[b] - 2 * h) / (axis[b] - axis[a]) +
          (heights[c][i] + heights[d][i] - 2 * h) / (axis[d] - axis[c]);
        occlusion += Math.min(0.31, Math.max(0, curvature * 0.24));
      }
      // Cross the tangents after displacement so undercut normals point down.
      const dx = axis[right] - axis[left],
        dy = row[right] - row[left],
        dz = depth[j][right] - depth[j][left];
      const rise = heights[front][i] - heights[back][i],
        run = depth[front][i] - depth[back][i];
      const id = vertex(axis[i], h, depth[j][i], rise * dz - run * dy, run * dx, -rise * dx, 0, light, 1 - occlusion);
      if (i && j) indices.push(id - width - 1, id - width, id, id - width - 1, id, id - 1);
      return Math.max(cover, h);
    });
  }
  // Store contact shadows in the noise texture's alpha channel. A second
  // octave of noise repeats every 256 texels, shadows span the whole valley.
  const shadowSize = 1024;
  const surface = new Uint8Array(shadowSize * shadowSize * 2);
  for (let i = 0; i < shadowSize * shadowSize; i++) {
    surface[2 * i] = noise[(i & 255) + 256 * ((i >>> 10) & 255)];
    surface[2 * i + 1] = 255;
  }
  function castShadow(x: number, z: number, size: number) {
    const cx = (x + 32) * 16,
      cz = (z + 32) * 16,
      r = size * 16;
    for (let j = Math.floor(cz - 2 * r); j <= cz + 2 * r; j++)
      for (let i = Math.floor(cx - r); i <= cx + 3 * r; i++) {
        const dx = (i - cx) / r,
          dz = (j - cz) / r;
        const along = Math.min(1.6, Math.max(0, (dx + 0.46 * dz) / 1.21));
        const edge = (dx - along) ** 2 + (dz - 0.46 * along) ** 2;
        const index = 2 * (j * shadowSize + i) + 1;
        surface[index] = Math.min(surface[index], Math.max(0, Math.min(255, (edge - 0.32) * 310 + along * 46)));
      }
  }
  // Broken stones and clumps of dry grass across the valley floor.
  for (let k = 0; k < 670; k++) {
    const a = (random() - 0.5) * 2.75,
      r = 12 + random() * 13;
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = height(x, z) - 0.035;
    if (y > 1.1) continue;
    if (k < 300) {
      const size = 0.06 + random() ** 6 * 0.76;
      castShadow(x, z, size);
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
      const size = 0.13 + random() * 0.31;
      castShadow(x, z, size * 0.52);
      for (let i = 0; i < 10; i++) {
        const dx = random() - 0.5,
          dz = random() - 0.5;
        const id = vertex(x + dx * size, y, z + dz * size, 0, 0.2, 1, 2);
        vertex(x + (dx + 0.065) * size, y, z + (dz + 0.045) * size, 0, 0.2, 1, 2);
        vertex(x + dx * size * 1.8, y + size * (0.45 + random()), z + dz * size * 1.8, 0, 1, 0, 2);
        indices.push(id, id + 1, id + 2);
      }
    }
  }
  const sky = vertex(-1, -1, 0, 0, 1, 0, 3);
  vertex(3, -1, 0, 0, 1, 0, 3);
  vertex(-1, 3, 0, 0, 1, 0, 3);
  indices.push(sky, sky + 1, sky + 2);
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), surface };
}

export const VS = `
attribute vec3 aPosition,aNormal;
attribute float aKind,aLight,aAmbient;
uniform vec2 uView;
uniform float uZoom,uAspect;
varying vec3 world,normal,ray;
varying float kind,visibility,occlusion;
void main(){
 float a=uView.x;
 vec3 radial=vec3(sin(a),0.,cos(a)),right=vec3(cos(a),0.,-sin(a));
 vec3 eye=radial*28.*uZoom+vec3(0.,2.8+uView.y*10.,0.);
 vec3 forward=normalize(vec3(0.,6.,0.)-eye),up=cross(right,forward);
 vec2 field=vec2(uAspect,1.)*max(.47,.69/uAspect);
 world=aPosition; normal=normalize(aNormal); kind=aKind; visibility=aLight; occlusion=aAmbient;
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
uniform sampler2D uNoise,uAtlas,uCliff;
uniform float uTime,uLoaded,uCliffReady;
varying vec3 world,normal,ray;
varying float kind,visibility,occlusion;
float noiseAt(vec2 p){return texture2D(uNoise,p/1024.).r;}
// Mirrored coordinates keep every sample inside its material quadrant.
vec3 material(vec2 tile,vec2 uv){
  vec2 t=abs(fract(uv*.5)*2.-1.);
  return texture2D(uAtlas,tile*.5+.008+.484*t,-1.25).rgb;
}
void main(){
 vec3 dir=normalize(ray),sun=normalize(vec3(-.69,.45,-1.));
 float glow=max(0.,dot(dir,sun));
 vec3 mist=mix(vec3(.55,.62,.71),vec3(1.,.74,.5),pow(glow,4.));
 vec3 col;
 if(kind>2.5){
   vec2 uv=vec2(.49+atan(dir.x,-dir.z)*.52+.022*sin(.043*uTime),dir.y*1.5);
   vec3 cloud=material(vec2(1.),uv);
   col=mix(mist,mix(vec3(.22,.33,.5),cloud,uLoaded),smoothstep(.0,.34,dir.y));
   col+=vec3(1.,.65,.29)*(.23*pow(glow,6.)+.49*pow(glow,38.)+.7*pow(glow,360.)+smoothstep(.99982,.99997,glow));
 }else{
   vec3 N=normalize(normal);
   float grain=noiseAt(world.xz*3.+world.y);
   float macro=noiseAt(world.xz*.54);
   vec2 plane=world.xz*.095;
   vec2 face=vec2((world.x+world.z*.39)*.069,world.y*.072+world.x*.012);
   face+=.025*(macro-.5)+.006*(grain-.5);
   vec3 rock=material(vec2(0.),face);
   // Project the two faces independently so a side wall never samples
   // a single column of rock. Retain the atlas as a coarse detail layer.
   float weight=smoothstep(.32,.92,abs(N.x));
   vec2 front=vec2(world.x,-world.y)*.053+.013*macro;
   vec2 side=vec2(-world.z,-world.y)*.071+.019*macro;
   vec3 cliff=mix(texture2D(uCliff,front).rgb,texture2D(uCliff,side).rgb,weight);
   rock=mix(rock,cliff*(.63+.83*rock),uCliffReady);
   vec3 stone=material(vec2(0.,1.),vec2(world.x-.67*world.z,world.y+.37*world.z)*.45);
   vec3 soil=material(vec2(1.,0.),plane+macro*.04)*(.62+.59*material(vec2(1.,0.),world.xz*.035));
   float steep=smoothstep(.14,.64,1.-N.y+world.y*.054+grain*.14);
   vec3 base=mix(soil,rock*(.68+.75*stone),steep);
   if(kind>.5)base=stone;
   base=mix(vec3(.48,.39,.31)*(.64+.72*grain),base,uLoaded);
   float contact=kind<.5 && world.y<2.?texture2D(uNoise,world.xz/64.+.5).a:1.;
   float shadow=clamp(visibility,0.,1.)*contact;
   // Finite differences of the limestone relief give a tangent-space
   // micro-normal. Fade it with distance to suppress sparkle on the skyline.
   vec2 texel=vec2(.0015,0.);
   vec2 uv=weight>.5?side:front;
   float center=texture2D(uCliff,uv).g;
   vec2 slope=vec2(texture2D(uCliff,uv+texel).g,texture2D(uCliff,uv+texel.yx).g)-center;
   vec3 bump=weight>.5?vec3(0.,slope.y,slope.x):vec3(-slope.x,slope.y,0.);
   float relief=uCliffReady*steep*(1.-smoothstep(30.,65.,length(ray)));
   vec3 micro=normalize(N+relief*1.35*(bump-N*dot(N,bump)));
   vec3 lightDir=normalize(vec3(-1.,.45,-.46));
   float lambert=max(0.,dot(micro,lightDir)+.12*(grain-.5));
   float roughness=clamp(.91-.34*center+.14*grain,.55,1.);
   float sheen=pow(max(0.,dot(micro,normalize(lightDir-dir))),mix(52.,6.,roughness));
   float rim=pow(1.-clamp(dot(N,-dir),0.,1.),3.)*smoothstep(.0,.45,lambert);
   vec3 ambient=vec3(.33,.43,.59)*(.72+.28*N.y)*occlusion;
   vec3 direct=vec3(1.29,.94,.57)*shadow*sqrt(lambert);
   col=base*(ambient*(.55+.45*contact)+direct)*(.83+.29*macro);
   col+=vec3(1.,.71,.36)*shadow*(.21*rim+.18*sheen*(1.-roughness));
   if(kind>1.5)col=mix(vec3(.065,.062,.039),vec3(.63,.48,.22),N.y*shadow);
   float dist=length(ray);
   float fog=1.-exp(-.004*dist-.043*max(0.,dist-41.)-.013*max(0.,dist-16.)*exp(-world.y*.29));
   col=mix(col,mist,fog);
   col+=vec3(.42,.21,.072)*pow(glow,15.)*smoothstep(6.,42.,dist);
 }
 // Directional shafts from gaps in the cloud layer fade near the ground.
 vec2 delta=dir.xy/max(.15,-dir.z)-sun.xy/(-sun.z);
 float angle=atan(delta.x,-delta.y);
 float shafts=noiseAt(vec2(14.*angle+.012*uTime,12.))*noiseAt(vec2(49.*angle,5.));
 float air=kind>2.5?1.:smoothstep(9.,53.,length(ray));
 col+=vec3(1.,.64,.29)*.119*shafts*air*pow(glow,7.)*smoothstep(.02,.3,length(delta));
 gl_FragColor=vec4(col,1.);
}`;
