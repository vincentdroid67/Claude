// Phone vibration. Samsung phones support it; other devices simply ignore it.

let enabled = true;
let lastBuzz = 0;

export function setVibrationEnabled(on: boolean): void {
  enabled = on;
}

export function buzz(pattern: number | number[], minGapMs = 0): void {
  if (!enabled) return;
  const now = performance.now();
  if (now - lastBuzz < minGapMs) return;
  lastBuzz = now;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not allowed here */
  }
}
