// Deterministic screenshot scenes behind ?shot=cover|cockpit|approach|landed.
// Each scene places the real plane and mission state at a hand-flown moment
// (the same numbers a player reaches mid-sortie), renders the real game, and
// sets window.__shotReady so the capture is of a settled frame, never a
// loading screen. Same seed, same frame, every run.

import { WORLD } from './config.js';
import { newPlane } from './flight.js';
import { startMission } from './missions.js';

export const SHOT_NAMES = ['cover', 'cockpit', 'approach', 'landed'];

export function stageShot(name) {
  const R = WORLD.runway;
  if (name === 'cockpit') {
    const mission = startMission(1);
    mission.ringIndex = 2; mission.rings[0].done = true; mission.rings[1].done = true; mission.score = 310;
    const p = newPlane(mission);
    p.x = 2727; p.y = 1541; p.heading = -2.45; p.altitude = 150; p.speed = 36; p.throttle = 0.52; p.bank = 0.18; p.fuel = 47;
    return { mission, plane: p, view: 'cockpit', screen: 'play' };
  }
  if (name === 'approach') {
    const mission = startMission(0);
    mission.ringIndex = mission.rings.length; mission.rings.forEach((r) => { r.done = true; }); mission.score = 780;
    const p = newPlane(mission);
    const ax = Math.cos(R.heading); const ay = Math.sin(R.heading);
    p.x = R.x - ax * 500; p.y = R.y - ay * 500;
    p.heading = Math.atan2(ax, -ay); p.altitude = 78; p.speed = 27; p.throttle = 0.34; p.flaps = 2; p.gearDown = true; p.fuel = 51;
    return { mission, plane: p, view: 'chase', screen: 'play' };
  }
  if (name === 'landed') {
    const mission = startMission(0);
    mission.ringIndex = mission.rings.length; mission.rings.forEach((r) => { r.done = true; }); mission.score = 820; mission.finished = true;
    const p = newPlane(mission);
    const ax2 = Math.cos(R.heading); const ay2 = Math.sin(R.heading);
    p.x = R.x + ax2 * 60; p.y = R.y + ay2 * 60;
    p.heading = Math.atan2(ax2, -ay2); p.altitude = 8.4; p.speed = 12; p.throttle = 0.05; p.flaps = 2; p.gearDown = true; p.fuel = 49;
    p.landed = true; p.touchdown = { rating: 'SMOOTH', sink: 1.8, surface: 'runway', speed: 24 };
    return { mission, plane: p, view: 'chase', screen: 'complete' };
  }
  // cover (default): sortie 1, two rings ahead, runway on the headland.
  const mission = startMission(0);
  mission.ringIndex = 1; mission.rings[0].done = true; mission.score = 145;
  const p = newPlane(mission);
  p.x = 3421; p.y = 287; p.heading = -2.53; p.altitude = 102; p.speed = 39; p.throttle = 0.58; p.bank = 0.1; p.fuel = 58;
  return { mission, plane: p, view: 'chase', screen: 'play' };
}
