import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountDeviceTilt } from '../../src/scenes/device-tilt';

function orientation(beta: number | null, gamma: number | null) {
  const event = new Event('deviceorientation');
  Object.assign(event, { beta, gamma });
  window.dispatchEvent(event);
}

describe('mobile device tilt', () => {
  let button: HTMLButtonElement;
  let dispose: () => void;
  const onTilt = vi.fn();
  beforeEach(() => {
    button = document.createElement('button');
    button.hidden = true;
    const storage = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
    vi.stubGlobal('DeviceOrientationEvent', class extends Event {});
    onTilt.mockClear();
    dispose = () => {};
  });
  afterEach(() => {
    dispose();
    vi.unstubAllGlobals();
  });
  it('calibrates on the first reading, limits movement and resets on disable', () => {
    dispose = mountDeviceTilt(button, onTilt);
    button.click();
    orientation(null, 10);
    orientation(10, 10);
    expect(onTilt).not.toHaveBeenCalled();
    orientation(70, -40);
    expect(onTilt).toHaveBeenLastCalledWith(-1, 1);
    button.click();
    expect(onTilt).toHaveBeenLastCalledWith(0, 0);
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });
  it('removes the listener without allowing late permission to re-enable it', async () => {
    let grant: (value: string) => void = () => {};
    const permission = new Promise<string>((resolve) => {
      grant = resolve;
    });
    vi.stubGlobal(
      'DeviceOrientationEvent',
      class extends Event {
        static requestPermission = () => permission;
      },
    );
    dispose = mountDeviceTilt(button, onTilt);
    button.click();
    dispose();
    grant('granted');
    await permission;
    await Promise.resolve();
    orientation(0, 0);
    orientation(24, 30);
    expect(onTilt).toHaveBeenCalledTimes(1);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    dispose = () => {};
  });
  it('hides the control when a coarse mobile pointer is unavailable', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    dispose = mountDeviceTilt(button, onTilt);
    expect(button.hidden).toBe(true);
  });
  it('reports denied permission', async () => {
    vi.stubGlobal(
      'DeviceOrientationEvent',
      class extends Event {
        static requestPermission = async () => 'denied';
      },
    );
    dispose = mountDeviceTilt(button, onTilt);
    button.click();
    await Promise.resolve();
    expect(button.textContent).toBe('Motion access denied');
    expect(button.disabled).toBe(false);
  });
});
