import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mountDaniel } = vi.hoisted(() => ({
  mountDaniel: vi.fn<typeof import('../../src/experience/mountDaniel.js').mountDaniel>(() => vi.fn()),
}));
vi.mock('../../src/experience/mountDaniel.js', () => ({ mountDaniel }));

import DanielApp from '../../src/app/DanielApp.tsx';

describe('Daniel microsite React entry', () => {
  let container: HTMLDivElement;
  let root: Root | null;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    mountDaniel.mockClear();
  });

  afterEach(() => {
    if (root) act(() => root?.unmount());
    container.remove();
  });

  it('mounts the study experience and disposes its renderers on unmount', () => {
    const dispose = vi.fn();
    mountDaniel.mockReturnValue(dispose);

    act(() => root?.render(<DanielApp />));

    expect(container.querySelector('#main')).not.toBeNull();
    expect(container.querySelector('#scripture-dialog')).not.toBeNull();
    expect(mountDaniel).toHaveBeenCalledWith(container.querySelector('#main'), expect.any(Function));

    act(() => root?.unmount());

    expect(dispose).toHaveBeenCalledOnce();
    root = null;
  });

  it('shows the notes recovery links when startup fails', () => {
    mountDaniel.mockImplementation((_main, onError) => {
      onError?.(new Error('Startup failed'));
      return vi.fn();
    });

    act(() => root?.render(<DanielApp />));

    expect(container.querySelector('#site-boot')?.getAttribute('data-state')).toBe('error');
    expect(container.querySelector('#boot-recovery')?.hasAttribute('hidden')).toBe(false);
    expect(container.querySelector('a[href="/daniel/assets/Daniel_Studies_1-8.pdf"]')).not.toBeNull();
  });
});
