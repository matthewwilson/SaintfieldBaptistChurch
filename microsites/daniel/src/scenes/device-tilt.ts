const TILT_SESSION_KEY = 'daniel-device-tilt-enabled';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function readEnabled() {
  try {
    return sessionStorage.getItem(TILT_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveEnabled(enabled: boolean) {
  try {
    if (enabled) sessionStorage.setItem(TILT_SESSION_KEY, 'true');
    else sessionStorage.removeItem(TILT_SESSION_KEY);
  } catch {
    // Tilt remains available for this scene when storage is disabled.
  }
}

export function mountDeviceTilt(button: HTMLButtonElement | null, onTilt: (x: number, y: number) => void) {
  if (!button || typeof window.DeviceOrientationEvent !== 'function') return () => {};
  if (!window.matchMedia('(max-width: 700px) and (pointer: coarse)').matches) return () => {};

  let enabled = false;
  let baseline: { beta: number; gamma: number } | null = null;
  let disposed = false;

  const updateButton = () => {
    button.hidden = false;
    button.textContent = enabled ? 'Tilt enabled' : 'Enable tilt';
    button.setAttribute('aria-pressed', String(enabled));
  };

  const handleOrientation = (event: DeviceOrientationEvent) => {
    if (event.beta === null || event.gamma === null) return;
    if (!baseline) {
      baseline = { beta: event.beta, gamma: event.gamma };
      return;
    }
    const beta = event.beta - baseline.beta;
    let gamma = event.gamma - baseline.gamma;
    if (gamma > 180) gamma -= 360;
    if (gamma < -180) gamma += 360;
    onTilt(clamp(gamma / 24, -1, 1), clamp(beta / 30, -1, 1));
  };

  const enable = () => {
    if (enabled) return;
    enabled = true;
    baseline = null;
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });
    saveEnabled(true);
    updateButton();
  };

  const disable = () => {
    if (!enabled) return;
    enabled = false;
    baseline = null;
    window.removeEventListener('deviceorientation', handleOrientation);
    saveEnabled(false);
    onTilt(0, 0);
    updateButton();
  };

  const handleClick = async () => {
    if (enabled) {
      disable();
      return;
    }
    const requestPermission = (
      window.DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }
    ).requestPermission;
    if (typeof requestPermission === 'function') {
      button.disabled = true;
      try {
        if ((await requestPermission.call(window.DeviceOrientationEvent)) !== 'granted') {
          button.textContent = 'Motion access denied';
          return;
        }
      } catch {
        button.textContent = 'Motion access unavailable';
        return;
      } finally {
        button.disabled = false;
      }
    }
    if (!disposed) enable();
  };

  updateButton();
  button.addEventListener('click', handleClick);
  if (readEnabled()) enable();

  return () => {
    disposed = true;
    button.removeEventListener('click', handleClick);
    window.removeEventListener('deviceorientation', handleOrientation);
    onTilt(0, 0);
  };
}
