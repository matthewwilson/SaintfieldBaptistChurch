// biome-ignore-all lint/correctness/useHookAtTopLevel: WebGLRenderingContext.useProgram is not a React hook.
// biome-ignore-all lint/suspicious/useIterableCallbackReturn: Renderer callbacks intentionally return cleanup values.

import { cameraIntro } from './camera-intro.js';
import { mountDeviceTilt } from './device-tilt.js';
import { FS, landscape, VS } from './kingdom.js';

const IMAGE = '/daniel/assets/scene-8-kingdom.jpg';
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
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
      const offset = intro.offset(now);
      x = (Math.PI / 36) * offset;
      z = 1 / (1 + 0.04 * offset);
    } else {
      x = lerp(x, tx, ease);
      z = lerp(z, tz, ease);
    }
    y = lerp(y, ty, ease);
    tiltX = lerp(tiltX, targetTiltX, ease);
    tiltY = lerp(tiltY, targetTiltY, ease);
    const aspect = canvas.width / canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.12, 0.17, 0.23, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p);
    gl.uniform1f(uni.uAspect, aspect);
    gl.uniform2f(uni.uView, x + tiltX, y + tiltY);
    gl.uniform1f(uni.uZoom, 1 / z);
    gl.uniform1f(uni.uTime, motion.matches ? 0 : now * 0.001);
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
      tx = clamp(tx - dx * 0.007, -0.72, 0.72);
      ty = clamp(ty + dy * 0.003, -0.08, 0.5);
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
  const layers = [
    { unit: 1, sampler: 'uAtlas', flag: 'uLoaded', file: 'kingdom-materials' },
    { unit: 2, sampler: 'uCliff', flag: 'uCliffReady', file: 'kingdom-limestone' },
  ].map((layer) => ({ ...layer, image: new Image(), texture: null as WebGLTexture | null }));
  function uploadMaterials(layer: (typeof layers)[number]) {
    if (!alive || !gl || !layer.texture || !layer.image.naturalWidth || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE0 + layer.unit);
    gl.bindTexture(gl.TEXTURE_2D, layer.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer.image);
    if (gl.getError() !== gl.NO_ERROR) return;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
    if (anisotropy)
      gl.texParameterf(
        gl.TEXTURE_2D,
        anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    gl.uniform1f(uni[layer.flag], 1);
    invalidate();
  }
  for (const layer of layers) {
    on(layer.image, 'load', () => uploadMaterials(layer));
    layer.image.src = `/daniel/assets/${layer.file}.jpg`;
  }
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
      const m = landscape();
      vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, m.vertices, gl.STATIC_DRAW);
      ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
      count = m.indices.length;
      for (const [name, size, offset] of [
        ['aPosition', 3, 0],
        ['aNormal', 3, 12],
        ['aKind', 1, 24],
        ['aLight', 1, 28],
        ['aAmbient', 1, 32],
      ] as const) {
        const location = gl.getAttribLocation(p, name);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, 36, offset);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      for (const name of ['uNoise', 'uAspect', 'uView', 'uZoom', 'uTime']) uni[name] = gl.getUniformLocation(p, name);
      tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.LUMINANCE_ALPHA,
        1024,
        1024,
        0,
        gl.LUMINANCE_ALPHA,
        gl.UNSIGNED_BYTE,
        m.surface,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(uni.uNoise, 0);
      if (gl.getError() !== gl.NO_ERROR) throw Error('Texture upload failed');
      for (const layer of layers) {
        layer.texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + layer.unit);
        gl.bindTexture(gl.TEXTURE_2D, layer.texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        gl.uniform1i(gl.getUniformLocation(p, layer.sampler), layer.unit);
        uni[layer.flag] = gl.getUniformLocation(p, layer.flag);
        if (layer.image.complete) uploadMaterials(layer);
      }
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
  init();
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
          for (const layer of layers) gl.deleteTexture(layer.texture);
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
