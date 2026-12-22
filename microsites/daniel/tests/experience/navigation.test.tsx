import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DanielApp from '../../src/app/DanielApp';
import content from '../../src/data/content.json';
import { mountMountainWorld } from '../../src/scenes/mountain-world';
import { mountWorld } from '../../src/scenes/world';

vi.mock('../../src/scenes/world.js', () => ({ mountWorld: vi.fn(() => null) }));
vi.mock('../../src/scenes/mountain-world.js', () => ({
  mountMountainWorld: vi.fn(() => ({ kind: 'mountain-world', dispose: vi.fn() })),
}));

describe('Daniel study navigation', () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })),
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false })),
    );
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn(() => 1),
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });
  function open(hash: string) {
    history.replaceState(null, '', '/daniel/' + hash);
    act(() => root.render(<DanielApp />));
  }
  it.each(content.studies)('opens study $id with the approved notes', (study) => {
    open('#study-' + study.id);
    expect(container.querySelector('#site-boot')?.getAttribute('data-state')).not.toBe('error');
    expect(container.querySelector('#main')?.textContent).toContain(study.title);
    expect(container.querySelector('#note-0')?.textContent).toBe(study.blocks[0].text);
    expect(container.querySelectorAll('[data-source-page]').length).toBeGreaterThanOrEqual(study.blocks.length);
    if (study.id === 7) {
      expect(mountWorld).toHaveBeenLastCalledWith(container.querySelector('.statue-stage'), 6, 'statue');
    } else if (study.id === 8) {
      expect(mountMountainWorld).toHaveBeenLastCalledWith(container.querySelector('.study-banner'), 'banner');
    } else {
      expect(mountWorld).toHaveBeenLastCalledWith(container.querySelector('.study-banner'), study.id - 1, 'banner');
    }
  });
  it('recovers from an invalid study URL and traverses the journey', () => {
    open('#study-99');
    expect(location.hash).toBe('#home');
    act(() => {
      history.replaceState(null, '', '#studies/8');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(container.querySelector('#scene-counter')?.textContent).toBe('08 / 08');
  });
});
