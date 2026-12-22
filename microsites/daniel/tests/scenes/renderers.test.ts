import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountMountainWorld } from '../../src/scenes/mountain-world';
import { mountWorld } from '../../src/scenes/world';

describe('renderer lifecycle', () => {
  let host: HTMLElement;
  let nextFrame: FrameRequestCallback | undefined;
  const disconnect = vi.fn();
  const draw = vi.fn();
  const deleteBuffer = vi.fn();
  const gl = new Proxy<Record<string, unknown>>(
    {
      checkFramebufferStatus: () => 1,
      FRAMEBUFFER_COMPLETE: 1,
      getShaderParameter: () => true,
      getProgramParameter: () => true,
      getAttribLocation: () => 0,
      isContextLost: () => false,
      getError: () => 0,
      NO_ERROR: 0,
      drawArrays: draw,
      drawElements: draw,
      deleteBuffer,
      getExtension: () => null,
    },
    { get: (target, key: string) => target[key] ?? (key === key.toUpperCase() ? 0 : () => ({})) },
  );
  beforeEach(() => {
    host = document.createElement('section');
    Object.defineProperties(host, { clientWidth: { value: 800, configurable: true }, clientHeight: { value: 500 } });
    host.getBoundingClientRect = () => ({
      width: 800,
      height: 500,
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 800,
      bottom: 500,
      toJSON: () => ({}),
    });
    document.body.append(host);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect = disconnect;
      },
    );
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect = disconnect;
      },
    );
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      nextFrame = callback;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const model = new ArrayBuffer(24);
    const view = new DataView(model);
    view.setUint32(0, 0x44414e33);
    view.setUint32(4, 1, true);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, arrayBuffer: async () => model })),
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => gl as unknown as WebGLRenderingContext,
    );
    draw.mockClear();
    deleteBuffer.mockClear();
  });
  afterEach(() => {
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  // Building the full procedural scenes is CPU intensive on shared CI runners.
  it('draws every world, handles context loss and releases resources', { timeout: 30_000 }, async () => {
    const world = mountWorld(host, 0);
    expect(world).not.toBeNull();
    if (!world) throw Error('World unavailable');
    try {
      for (let i = 0; i < 7; i++) {
        world.change(i);
        const time = performance.now() + 1000 + i * 300;
        Object.defineProperty(host, 'clientWidth', { value: 800, configurable: true });
        nextFrame?.(time);
        Object.defineProperty(host, 'clientWidth', { value: 390, configurable: true });
        nextFrame?.(time + 100);
        expect(host.dataset.rendering).toBe('webgl');
      }
      world.selectMaterial(2, true);
      world.enter();
      nextFrame?.(performance.now() + 5000);
      host.querySelector('canvas')?.dispatchEvent(new Event('webglcontextlost'));
      expect(host.dataset.rendering).toBe('illustrated');
      expect(draw).toHaveBeenCalled();
      await Promise.resolve();
    } finally {
      world.dispose();
    }
    expect(deleteBuffer).toHaveBeenCalled();
    expect(host.querySelector('canvas')).toBeNull();
  });
  it('supports statue focus, keyboard controls, and unavailable WebGL', { timeout: 30_000 }, async () => {
    const world = mountWorld(host, 6, 'statue');
    if (!world) throw Error('World unavailable');
    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      host.append(document.createElement('button'));
      host.lastElementChild?.classList.add('statue-point');
      let time = performance.now() + 100;
      for (const material of [0, 1, 4, 2]) {
        world.selectMaterial(material, true);
        time += 100;
        nextFrame?.(time);
      }
      for (const key of ['+', '-', 'Home']) {
        host.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        time += 100;
        nextFrame?.(time);
      }
      expect(draw).toHaveBeenCalled();
    } finally {
      world.dispose();
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(mountWorld(host, 0)).toBeNull();
  });
  it('renders decorative banners without direct camera controls', { timeout: 30_000 }, () => {
    const banner = mountWorld(host, 0, 'banner');
    if (!banner) throw Error('World unavailable');
    try {
      nextFrame?.(performance.now() + 100);
      expect(host.classList.contains('world-banner')).toBe(true);
      expect(host.querySelector('.world-guide')).toBeNull();
      host.dispatchEvent(new Event('pointerdown'));
      expect(host.classList.contains('world-dragging')).toBe(false);
      expect(host.querySelector('.world-tilt-button')).not.toBeNull();
    } finally {
      banner.dispose();
    }
    const mountain = mountMountainWorld(host, 'banner');
    try {
      host.querySelector('img')?.dispatchEvent(new Event('load'));
      nextFrame?.(performance.now() + 100);
      expect(host.dataset.rendering).toBe('mountain-webgl');
      expect(host.querySelector('.world-guide')).toBeNull();
      host.dispatchEvent(new Event('pointerdown'));
      expect(host.classList.contains('world-dragging')).toBe(false);
    } finally {
      mountain.dispose();
    }
  });
  it('retains the illustrated mountain on failed WebGL startup and disposes', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const world = mountMountainWorld(host);
    host.querySelector('img')?.dispatchEvent(new Event('load'));
    expect(host.dataset.rendering).toBe('mountain-still');
    world.dispose();
    expect(host.querySelector('canvas')).toBeNull();
  });
  it('draws the mountain and falls back on context loss', () => {
    const world = mountMountainWorld(host);
    host.querySelector('img')?.dispatchEvent(new Event('load'));
    nextFrame?.(performance.now() + 100);
    expect(host.dataset.rendering).toBe('mountain-webgl');
    host.querySelector('canvas')?.dispatchEvent(new Event('webglcontextlost'));
    expect(host.dataset.rendering).toBe('mountain-still');
    world.dispose();
    expect(deleteBuffer).toHaveBeenCalled();
  });
});
