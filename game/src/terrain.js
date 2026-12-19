// The Kite Harbour archipelago as pure functions of world position.
// No stored map: heightAt / surfaceAt answer for any (x, y), so the renderer,
// the collision checks and the missions all read the same ground truth.

import { WORLD } from './config.js';
import { cellHash } from './random.js';

const R = WORLD.runway;

function dist(x, y, cx, cy) { return Math.hypot(x - cx, y - cy); }

/** Island mass: two overlapping hills joined by the harbour headland. */
function landHeight(x, y) {
  const main = 150 * Math.exp(-((dist(x, y, 2500, 2400) ** 2) / (1500 ** 2)));
  const ridge = 210 * Math.exp(-((dist(x, y, 1500, 3300) ** 2) / (1050 ** 2)));
  const head = 60 * Math.exp(-((dist(x, y, 3600, 1100) ** 2) / (900 ** 2)));
  const valleyDip = -55 * Math.exp(-((dist(x, y, 2150, 2750) ** 2) / (520 ** 2)));
  return main + ridge + head + valleyDip - 46;
}

/** Coordinates along the runway centreline: u along, v across (metres). */
export function runwayFrame(x, y) {
  const dx = x - R.x; const dy = y - R.y;
  const c = Math.cos(R.heading); const s = Math.sin(R.heading);
  return { u: dx * c + dy * s, v: -dx * s + dy * c };
}

export function onRunway(x, y) {
  const f = runwayFrame(x, y);
  return Math.abs(f.u) <= R.length / 2 && Math.abs(f.v) <= R.width / 2;
}

/** Ground height in metres; the sea is 0 and the beach fades in below 6. */
export function heightAt(x, y) {
  if (onRunway(x, y)) return 8;
  const h = landHeight(x, y);
  // Flatten the headland apron so the approach is honest flying, not luck.
  const apron = Math.exp(-((dist(x, y, R.x, R.y) ** 2) / (620 ** 2)));
  return h * (1 - apron) + 8 * apron < 0 ? Math.max(h, -4) : h * (1 - apron) + 8 * apron;
}

/** What the surface looks like (and how it treats a forced landing). */
export function surfaceAt(x, y) {
  if (onRunway(x, y)) return 'runway';
  const h = heightAt(x, y);
  if (h < 2.5) return 'water';
  if (h < 6) return 'sand';
  // The river runs down the valley between the two hills.
  const river = Math.abs((x - 2150) - 0.35 * (y - 2750));
  if (river < 55 && h < 70) return 'water';
  if (dist(x, y, WORLD.town.x, WORLD.town.y) < 330) return 'town';
  if (h > 128) return 'rock';
  const cell = cellHash(Math.floor(x / 190), Math.floor(y / 190));
  if (cell > 0.72 && h > 26) return 'forest';
  return cell > 0.45 ? 'fieldB' : cell > 0.22 ? 'fieldA' : 'fieldC';
}

/** Project a world point into camera space for a plane at state (render + HUD). */
export function project(state, wx, wy, wz, view) {
  const dx = wx - state.x; const dy = wy - state.y;
  const sinH = Math.sin(state.heading); const cosH = Math.cos(state.heading);
  // Forward is (sinH, -cosH) on the chart; right is (cosH, sinH).
  const fwd = dx * sinH - dy * cosH;
  const right = dx * cosH + dy * sinH;
  if (fwd < 4) return null;
  const scale = (view.height * 0.92) / (fwd * Math.tan(view.fov / 2));
  const horizon = view.horizonBase - state.pitch * 340;
  // The chase camera flies 22 m above and behind the aircraft, so the ground
  // still reads as a surface (not a horizon line) in the landed frame.
  const camAlt = state.altitude + 22;
  const sx = view.width / 2 + right * scale + state.bank * fwd * 0.12;
  const sy = horizon + (camAlt - wz) * scale;
  return { x: sx, y: sy, scale, depth: fwd };
}
