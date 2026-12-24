// Start the clock on the first rendered frame, after scene setup.
export function cameraIntro(enabled: boolean) {
  let start: number | undefined;
  return {
    get active() {
      return enabled;
    },
    stop() {
      enabled = false;
    },
    offset(now: number) {
      if (!enabled) return 0;
      start ??= now;
      const progress = Math.min(1, (now - start) / 2400);
      if (progress === 1) enabled = false;
      return (1 - progress) ** 2;
    },
  };
}
