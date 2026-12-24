// biome-ignore-all lint/correctness/useHookAtTopLevel: WebGLRenderingContext.useProgram is not a React hook.
// biome-ignore-all lint/suspicious/useIterableCallbackReturn: Renderer callbacks intentionally return cleanup values.
/* Study 8: a continuous, quiet spatial landscape. The authored mountain
   photograph is projected onto a perspective-correct relief mesh. Its depth
   is deliberately composed by hand (sky, escarpment, foothills and near
   ground), not inferred from a colour channel or presented as a film. */
import { cameraIntro } from './camera-intro.js';
import { mountDeviceTilt } from './device-tilt.js';

const IMAGE = '/daniel/assets/scene-8-kingdom.jpg';
const ASPECT = 16 / 9;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const q = clamp((x - a) / (b - a), 0, 1);
  return q * q * (3 - 2 * q);
};
const ridge = [
  [0, 0.6],
  [0.09, 0.58],
  [0.16, 0.58],
  [0.22, 0.59],
  [0.27, 0.54],
  [0.31, 0.51],
  [0.35, 0.48],
  [0.39, 0.45],
  [0.42, 0.4],
  [0.46, 0.36],
  [0.49, 0.33],
  [0.53, 0.26],
  [0.57, 0.23],
  [0.6, 0.21],
  [0.64, 0.2],
  [0.68, 0.17],
  [0.72, 0.15],
  [0.76, 0.13],
  [0.8, 0.09],
  [0.84, 0.065],
  [0.88, 0.06],
  [0.91, 0.074],
  [0.95, 0.09],
  [1, 0.13],
];
function skyline(x: number) {
  for (let i = 1; i < ridge.length; i++)
    if (x <= ridge[i][0]) {
      const [a, b] = ridge[i - 1],
        [c, d] = ridge[i];
      return lerp(b, d, clamp((x - a) / (c - a), 0, 1));
    }
  return ridge[ridge.length - 1][1];
}
function relief(u: number, v: number) {
  const x = clamp(u, 0, 1),
    y = clamp(v, 0, 1),
    sil = skyline(x);
  const mountain = smooth(sil - 0.018, sil + 0.055, y);
  // Overlapping spurs, gullies and cliffs give the rock face depth rather
  // than sliding one flat picture. Near-ground rocks have greater parallax.
  const ribs = Math.sin(x * 21 + Math.sin(y * 9) * 1.4) * 1.6 + Math.sin(x * 51 - y * 29) * 0.62;
  const shoulder = 42 - 10 * smooth(0.3, 0.93, x) - 7 * smooth(sil, 0.74, y) + ribs * mountain;
  let d = lerp(107, shoulder, mountain);
  const basin = smooth(0.67, 0.86, y);
  let ground = lerp(22, 5.8, smooth(0.72, 1.02, y));
  ground -= 1.25 * Math.exp(-((x - 0.17) ** 2 / 0.012 + (y - 0.92) ** 2 / 0.006));
  ground -= 0.7 * Math.exp(-((x - 0.39) ** 2 / 0.008 + (y - 0.99) ** 2 / 0.004));
  ground -= 0.65 * Math.exp(-((x - 0.88) ** 2 / 0.01 + (y - 0.88) ** 2 / 0.008));
  d = lerp(d, ground, basin);
  return Math.max(4.7, d);
}
const VS = `
attribute vec3 aPosition;
attribute vec2 aUv;
uniform vec2 uFit;
uniform vec2 uView;
uniform float uFrameY;
uniform float uFrameX;
uniform float uZoom;
varying vec2 vUv;
varying float vDepth;
void main(){
 float d=aPosition.z;
 // Actual perspective projection, with a modest convergence offset so
 // the massive distant mountain does not move like a close object.
 vec2 xy=(aPosition.xy-uView+uView*d/31.0)*uFit*uZoom;
 xy.y+=uFrameY*d;xy.x+=uFrameX*d;
 gl_Position=vec4(xy,1.005571*d-1.002786,d);
 vUv=aUv;vDepth=d;
}`;
const FS = `
precision mediump float;
uniform sampler2D uPhoto;
uniform float uTime;
uniform float uAtmosphere;
varying vec2 vUv;
varying float vDepth;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 uv=clamp(vUv,vec2(.001),vec2(.999));
 vec3 col=texture2D(uPhoto,uv).rgb;
 // A thin, slow-moving veil across the valley. It remains transparent
 // enough that the original rock strata and vegetation are always visible.
 float q=noise(vec2(uv.x*7.0-uTime*.023,uv.y*24.0))*.65+noise(vec2(uv.x*16.0-uTime*.035,uv.y*38.0))*.35;
 float low=smoothstep(.60,.76,uv.y)*(1.0-smoothstep(.82,.91,uv.y));
 float depthMask=smoothstep(10.0,21.0,vDepth)*(1.0-smoothstep(49.0,80.0,vDepth));
 float haze=low*depthMask*smoothstep(.34,.85,q)*.105*uAtmosphere;
 col=mix(col,vec3(.77,.66,.48),haze);
 gl_FragColor=vec4(col,1.0);
}`;
function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const s = gl.createShader(type);
  if (!s) throw Error('Shader allocation failed');
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const msg = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw Error(msg ?? 'Shader compilation failed');
  }
  return s;
}
function mesh() {
  // Slightly overscanned edges. All UVs are projected from the original
  // reference camera into real world-space vertices with different depths.
  const nx = 180,
    ny = 110,
    verts = [],
    indices = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = -0.12 + (i / nx) * 1.24,
        v = -0.12 + (j / ny) * 1.24,
        d = relief(u, v);
      verts.push((u * 2 - 1) * d, (1 - v * 2) * d, d, u, v);
    }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        b = a + 1,
        c = a + nx + 1,
        e = c + 1;
      indices.push(a, b, c, b, e, c);
    }
  return {
    vertices: new Float32Array(verts),
    indices: new Uint16Array(indices),
  };
}
export function mountMountainWorld(host: HTMLElement, mode: 'journey' | 'banner' = 'journey') {
  const banner = mode === 'banner';
  const layer = document.createElement('div');
  layer.className = 'mountain-layer';
  layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'mountain-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  // A real image stays beneath the canvas, including on Safari while the
  // GPU is preparing or if the browser loses its WebGL context.
  const poster = document.createElement('img');
  poster.className = 'mountain-poster';
  poster.src = IMAGE;
  poster.alt = '';
  poster.draggable = false;
  layer.append(poster, canvas);
  host.prepend(layer);
  host.classList.add('mountain-view');
  const controls = document.createElement('div');
  controls.className = 'world-controls mountain-controls';
  controls.hidden = true;
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', banner ? 'Scene motion' : '3D mountain scene instructions');
  controls.innerHTML =
    '<div class="world-mode-group">' +
    (banner ? '' : '<span class="world-guide"><i></i><span>Drag to explore</span></span>') +
    '<button class="world-tilt-button" type="button" hidden aria-pressed="false">Enable tilt</button></div>';
  host.append(controls);
  let alive = true,
    ready = false,
    disposed = false,
    visible = true,
    frame = 0,
    dirty = true,
    last = 0,
    gl: WebGLRenderingContext | null = null,
    p: WebGLProgram | null = null,
    vb: WebGLBuffer | null = null,
    ib: WebGLBuffer | null = null,
    tex: WebGLTexture | null = null,
    count = 0,
    uni: Record<string, WebGLUniformLocation | null> = {},
    resizeObserver: ResizeObserver,
    intersection: IntersectionObserver,
    drag: { id: number; x: number; y: number; active: boolean } | null = null;
  let x = 0,
    y = 0,
    z = 1,
    tx = 0,
    ty = 0,
    tz = 1,
    tiltX = 0,
    tiltY = 0,
    targetTiltX = 0,
    targetTiltY = 0;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const intro = cameraIntro(!banner && !motion.matches);
  function stopIntro() {
    if (!intro.active) return;
    intro.stop();
    tx = x;
    tz = z;
  }
  const handlers: (() => void)[] = [];
  const on = <
    K extends keyof (HTMLElementEventMap &
      DocumentEventMap &
      MediaQueryListEventMap & { webglcontextlost: Event; webglcontextrestored: Event }),
  >(
    el: EventTarget,
    name: K,
    fn: (
      event: (HTMLElementEventMap &
        DocumentEventMap &
        MediaQueryListEventMap & { webglcontextlost: Event; webglcontextrestored: Event })[K],
    ) => void,
    options?: AddEventListenerOptions,
  ) => {
    el.addEventListener(name, fn as EventListener, options);
    handlers.push(() => el.removeEventListener(name, fn as EventListener, options));
  };
  const tiltButton = controls.querySelector<HTMLButtonElement>('.world-tilt-button');
  handlers.push(
    mountDeviceTilt(tiltButton, (tilt, lift) => {
      if (tilt || lift) stopIntro();
      targetTiltX = tilt * (banner ? 0.05 : 0.075);
      targetTiltY = lift * (banner ? 0.03 : 0.045);
      invalidate();
    }),
  );
  function invalidate() {
    dirty = true;
    if (!frame && ready && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function fallback() {
    ready = false;
    cancelAnimationFrame(frame);
    frame = 0;
    layer.classList.remove('mountain-painted');
    host.classList.remove('world-ready');
    host.classList.remove('world-dragging');
    controls.hidden = true;
    drag = null;
    host.dataset.rendering = 'mountain-still';
    const content = host.querySelector<HTMLElement>('.journey-inner');
    if (content) content.inert = false;
  }
  function resize() {
    if (!ready) return;
    const b = layer.getBoundingClientRect(),
      dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    if (!b.width || !b.height) return;
    const density = Math.min(dpr, 1800 / b.width, 1100 / b.height);
    canvas.width = Math.max(1, Math.round(b.width * density));
    canvas.height = Math.max(1, Math.round(b.height * density));
    invalidate();
  }
  function draw(now: number) {
    frame = 0;
    if (!gl || !alive || !ready || !visible || document.hidden) return;
    if (!dirty && !motion.matches && last && now - last < 30) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min(80, now - (last || now));
    last = now;
    const ease = motion.matches ? 1 : 1 - Math.exp(-Math.max(12, dt) / 115);
    if (intro.active) {
      // The depth mesh has limited overscan, so use lateral parallax and a small push.
      const offset = intro.offset(now);
      x = 0.25 * offset;
      z = 1 - 0.01 * offset;
    } else {
      x = lerp(x, tx, ease);
      z = lerp(z, tz, ease);
    }
    y = lerp(y, ty, ease);
    tiltX = lerp(tiltX, targetTiltX, ease);
    tiltY = lerp(tiltY, targetTiltY, ease);
    const aspect = canvas.width / canvas.height;
    const fit = aspect > ASPECT ? [1, aspect / ASPECT] : [ASPECT / aspect, 1];
    // Desktop crop is centred vertically; mobiles have the full 16:9 image.
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.12, 0.17, 0.23, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p);
    gl.uniform2f(uni.uFit, fit[0], fit[1]);
    gl.uniform2f(uni.uView, x + tiltX, y + tiltY);
    gl.uniform1f(uni.uFrameY, -Math.max(0, fit[1] - 1) * 0.82);
    gl.uniform1f(uni.uFrameX, -Math.max(0, fit[0] - 1) * 0.78);
    gl.uniform1f(uni.uZoom, z * 1.018);
    gl.uniform1f(uni.uTime, now * 0.001);
    gl.uniform1f(uni.uAtmosphere, motion.matches ? 0 : 1);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    if (gl.isContextLost()) {
      fallback();
      return;
    }
    if (!layer.classList.contains('mountain-painted')) {
      layer.classList.add('mountain-painted');
      host.classList.add('world-ready');
      controls.hidden = false;
      host.dataset.rendering = 'mountain-webgl';
      host.dataset.firstFrame = 'true';
    }
    dirty = false;
    if (
      !motion.matches ||
      Math.abs(x - tx) +
        Math.abs(y - ty) +
        Math.abs(z - tz) +
        Math.abs(tiltX - targetTiltX) +
        Math.abs(tiltY - targetTiltY) >
        0.0001
    )
      frame = requestAnimationFrame(draw);
  }
  function action(key: string) {
    if (!ready) return;
    stopIntro();
    if (key === 'left') tx = clamp(tx - 0.32, -0.72, 0.72);
    if (key === 'right') tx = clamp(tx + 0.32, -0.72, 0.72);
    if (key === 'plus') tz = clamp(tz * 1.14, 1, 1.48);
    if (key === 'minus') tz = clamp(tz / 1.14, 1, 1.48);
    if (key === 'reset') {
      tx = ty = 0;
      tz = 1;
    }
    invalidate();
  }
  if (!banner) {
    on(host, 'pointerdown', (e) => {
      if (
        !ready ||
        (e.target instanceof Element && e.target.closest('button,a,input,select,.journey-copy')) ||
        e.button !== 0
      )
        return;
      stopIntro();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false };
    });
    on(host, 'pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.active = true;
        host.setPointerCapture(e.pointerId);
        host.classList.add('world-dragging');
      }
      tx = clamp(tx - dx * 0.006, -0.72, 0.72);
      ty = clamp(ty + dy * 0.005, -0.27, 0.27);
      drag.x = e.clientX;
      drag.y = e.clientY;
      invalidate();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      on(host, type, () => {
        drag = null;
        host.classList.remove('world-dragging');
      });
    on(host, 'keydown', (e) => {
      if (e.target === host && ['Home', '+', '=', '-'].includes(e.key)) {
        e.preventDefault();
        action(e.key === 'Home' ? 'reset' : e.key === '-' ? 'minus' : 'plus');
      }
    });
  }
  on(document, 'visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else invalidate();
  });
  on(motion, 'change', () => {
    if (motion.matches) intro.stop();
    invalidate();
  });
  on(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    if (alive) fallback();
  });
  on(canvas, 'webglcontextrestored', () => {
    if (alive) init();
  });
  function init() {
    try {
      gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: true,
        depth: true,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false,
      });
      if (!gl) throw Error('WebGL unavailable');
      const vs = shader(gl, gl.VERTEX_SHADER, VS),
        fs = shader(gl, gl.FRAGMENT_SHADER, FS);
      p = gl.createProgram();
      if (!p) throw Error('Program allocation failed');
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) ?? 'Program linking failed');
      gl.useProgram(p);
      const m = mesh();
      vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, m.vertices, gl.STATIC_DRAW);
      ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
      count = m.indices.length;
      const pos = gl.getAttribLocation(p, 'aPosition'),
        uv = gl.getAttribLocation(p, 'aUv');
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(uv);
      gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 20, 12);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      for (const name of ['uPhoto', 'uFit', 'uView', 'uFrameY', 'uFrameX', 'uZoom', 'uTime', 'uAtmosphere'])
        uni[name] = gl.getUniformLocation(p, name);
      tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, poster);
      gl.uniform1i(uni.uPhoto, 0);
      if (gl.getError() !== gl.NO_ERROR) throw Error('Texture upload failed');
      ready = true;
      resize();
      invalidate();
    } catch (err) {
      console.warn(
        'Mountain 3D unavailable; retaining landscape artwork:',
        err instanceof Error ? err.message : String(err),
      );
      fallback();
    }
  }
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(layer);
  intersection = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    if (visible) invalidate();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  intersection.observe(layer);
  if (poster.complete && poster.naturalWidth) init();
  else {
    on(
      poster,
      'load',
      () => {
        if (alive) init();
      },
      { once: true },
    );
    on(poster, 'error', fallback, { once: true });
  }
  return {
    kind: 'mountain-world' as const,
    dispose() {
      if (disposed) return;
      disposed = true;
      alive = false;
      cancelAnimationFrame(frame);
      handlers.forEach((fn) => fn());
      resizeObserver.disconnect();
      intersection.disconnect();
      if (gl) {
        try {
          gl.deleteBuffer(vb);
          gl.deleteBuffer(ib);
          gl.deleteTexture(tex);
          gl.deleteProgram(p);
          if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
        } catch {}
      }
      layer.remove();
      controls.remove();
      host.classList.remove('mountain-view', 'world-ready', 'world-dragging');
      delete host.dataset.rendering;
      delete host.dataset.firstFrame;
    },
  };
}
