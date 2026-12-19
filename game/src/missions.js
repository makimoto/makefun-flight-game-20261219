// Three sorties with different jobs, weather and pressure.
// Ring courses are laid out over named terrain so each sortie teaches a
// different piece of flying: discipline, crosswind drops, then a dusk final.

import { SCORE } from './config.js';
import { heightAt } from './terrain.js';

function ring(x, y, alt) { return { x, y, alt, done: false }; }
function drop(x, y) { return { x, y, done: false, result: null }; }

export const MISSIONS = [
  {
    name: 'First Post', code: 'SORTIE 1 — FIRST POST',
    brief: 'Six rings over the harbour in calm dawn air, then land at Kite Harbour.',
    wind: 0.25, fuel: 62, seed: 11, sky: 'dawn',
    rings: [ring(3050, 820, 95), ring(2750, 1250, 110), ring(2350, 1750, 120), ring(2550, 2300, 130), ring(3050, 2150, 115), ring(3380, 1620, 95)],
    drops: [],
  },
  {
    name: 'Valley Mail', code: 'SORTIE 2 — VALLEY MAIL',
    brief: 'Thread the valley rings in a crosswind and drop two mail bags low over the marked fields.',
    wind: 0.65, fuel: 54, seed: 29, sky: 'morning',
    rings: [ring(2900, 1050, 100), ring(2450, 1700, 105), ring(2150, 2400, 90), ring(2050, 3050, 110), ring(2450, 3350, 130), ring(2950, 2900, 120), ring(3200, 2250, 110), ring(3450, 1650, 95)],
    drops: [drop(2280, 2080), drop(2720, 3180)],
  },
  {
    name: 'Dusk Return', code: 'SORTIE 3 — DUSK RETURN',
    brief: 'Ridge rings at dusk with gusts and a light tank. The landing grade is the score.',
    wind: 1.0, fuel: 44, seed: 47, sky: 'dusk',
    rings: [ring(3150, 950, 105), ring(2600, 1450, 130), ring(1950, 2050, 150), ring(1550, 2850, 165), ring(1900, 3400, 150), ring(2650, 3150, 125), ring(3300, 2100, 105)],
    drops: [],
  },
];

/** Fresh mutable copy of a mission for one attempt. */
export function startMission(index) {
  const m = MISSIONS[index];
  return {
    ...m, index,
    rings: m.rings.map((r) => ({ ...r })),
    drops: m.drops.map((d) => ({ ...d })),
    ringIndex: 0, score: 0, startedAt: 0, ringStartedAt: 0, finished: false,
  };
}

/** Check ring passage, mail drops and scoring for the current plane state. */
export function updateMission(m, p, events, dropReleased) {
  const target = m.rings[m.ringIndex];
  if (target) {
    const d = Math.hypot(p.x - target.x, p.y - target.y);
    const da = Math.abs(p.altitude - target.alt);
    if (d < 85 && da < 42) {
      target.done = true;
      const elapsed = p.elapsed - m.ringStartedAt;
      const bonus = Math.max(0, Math.round(SCORE.ringTimeBonusMax - elapsed * 0.5));
      m.score += SCORE.ring + bonus;
      m.ringIndex += 1; m.ringStartedAt = p.elapsed;
      events |= 1; // EVENT_RING (kept numeric to avoid an import cycle)
    } else if (d < 26 && da >= 42) {
      // Threaded the pylon line at the wrong height: a scrape, not a pass.
    }
  }
  if (dropReleased) {
    for (const d of m.drops) {
      if (d.done) continue;
      const dist = Math.hypot(p.x - d.x, p.y - d.y);
      const agl = p.altitude - heightAt(p.x, p.y);
      if (dist < 130 && agl < 65) {
        d.done = true; d.result = dist < 55 ? 'PERFECT' : 'GOOD';
        m.score += dist < 55 ? SCORE.dropPerfect : SCORE.dropGood;
        events |= 2; // EVENT_DROP
      } else if (dist < 130) {
        d.done = true; d.result = 'TOO HIGH — LOST';
      }
    }
  }
  return events;
}

/** Final score once the wheels are down (or the sortie has ended in a crash). */
export function finishScore(m, p) {
  if (!p.touchdown) return m.score;
  const t = p.touchdown;
  let total = m.score + Math.round(p.fuel * SCORE.fuelPerLitre) + Math.round(p.damage * SCORE.damagePerPoint);
  if (t.rating === 'SMOOTH') total += SCORE.landingSmooth;
  if (t.rating === 'FIRM') total += SCORE.landingFirm;
  if (t.rating === 'HARD') total += SCORE.landingHard;
  return total;
}

export function nextRingLabel(m) {
  const target = m.rings[m.ringIndex];
  if (target) return `RING ${m.ringIndex + 1}/${m.rings.length}`;
  const open = m.drops.find((d) => !d.done);
  if (open) return 'MAIL DROP — RELEASE LOW (SPACE)';
  return 'LAND AT KITE HARBOUR RUNWAY';
}
