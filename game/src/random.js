// Deterministic seeded randomness: the same seed always builds the same
// archipelago and the same gust pattern, which is what makes the screenshot
// scenes and the playtest scores reproducible.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A gust value in [-1, 1] that varies smoothly with time for a given seed. */
export function gustAt(seed, t) {
  const s = Math.sin(t * 0.7 + seed * 1.7) * 0.55
    + Math.sin(t * 1.9 + seed * 4.1) * 0.3
    + Math.sin(t * 4.3 + seed * 9.3) * 0.15;
  return Math.max(-1, Math.min(1, s));
}

/** Stable hash of a world cell, used for patchwork fields and forest clumps. */
export function cellHash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
