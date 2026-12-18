// Small seeded random helpers. Same seed = same customer, so a day can be restored.

export type Rng = () => number;

/** mulberry32: tiny, fast, good enough for game content. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const range = (r: Rng, a: number, b: number): number => a + (b - a) * r();
export const int = (r: Rng, a: number, b: number): number => Math.floor(range(r, a, b + 1));
export const chance = (r: Rng, p: number): boolean => r() < p;

export function pick<T>(r: Rng, list: readonly T[]): T {
  return list[Math.floor(r() * list.length) % list.length];
}

export function shuffle<T>(r: Rng, list: readonly T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Weighted pick: items with weight <= 0 are never chosen. */
export function pickWeighted<T>(r: Rng, list: readonly T[], weight: (item: T) => number): T {
  const total = list.reduce((s, it) => s + Math.max(0, weight(it)), 0);
  let x = r() * total;
  for (const it of list) {
    x -= Math.max(0, weight(it));
    if (x <= 0) return it;
  }
  return list[list.length - 1];
}
