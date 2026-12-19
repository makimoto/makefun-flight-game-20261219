// The Kite K-2 flight model: a small, honest arcade model.
// Speed is earned with throttle and spent by drag, climb and turns; below the
// stall the nose drops whether the pilot likes it or not; landings are graded
// on sink rate, bank and surface, so the last 100 feet are a real decision.

import { PLANE, WORLD } from './config.js';
import { heightAt, onRunway, surfaceAt } from './terrain.js';
import { gustAt } from './random.js';

export const EVENT_RING = 1;
export const EVENT_DROP = 2;
export const EVENT_TOUCHDOWN = 4;
export const EVENT_CRASH = 8;
export const EVENT_DAMAGE = 16;

export function newPlane(mission) {
  const r = WORLD.runway;
  // Start on final for the home runway, gear down, at a teaching speed.
  const back = 1500;
  const ax = Math.cos(r.heading); const ay = Math.sin(r.heading);
  return {
    x: r.x - ax * back,
    y: r.y - ay * back,
    altitude: 120, heading: Math.atan2(ax, -ay), pitch: 0, bank: 0,
    speed: 34, throttle: 0.45, throttleTarget: 0.45,
    verticalSpeed: 0, fuel: mission.fuel, damage: 0,
    gearDown: true, flaps: 0, brake: false, onGround: false,
    stalled: false, crashed: false, landed: false, wind: mission.wind,
    seed: mission.seed, elapsed: 0, touchdown: null,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Advance the plane one step. input: {pitch, roll, throttleDelta, ...}. */
export function stepPlane(p, input, dt) {
  if (p.crashed || p.landed) return 0;
  let events = 0;
  p.elapsed += dt;

  // Controls and configuration changes arrive as edges from input.js.
  if (input.toggleGear) p.gearDown = !p.gearDown;
  if (input.cycleFlaps) p.flaps = (p.flaps + 1) % 3; // 0 up, 1 half, 2 full
  p.brake = !!input.brake;
  p.throttleTarget = clamp(p.throttleTarget + (input.throttleDelta || 0) * dt * 1.4, PLANE.minThrottle, PLANE.maxThrottle);
  const tRate = PLANE.throttleRate * dt;
  p.throttle += clamp(p.throttleTarget - p.throttle, -tRate, tRate);

  // Roll and pitch respond at every speed, softer when slow (criterion: feel).
  const authority = clamp(p.speed / PLANE.cruiseSpeed, 0.35, 1.15);
  p.bank = clamp(p.bank + (input.roll || 0) * PLANE.rollRate * authority * dt - p.bank * 0.9 * dt * (input.roll ? 0 : 1), -PLANE.maxBank, PLANE.maxBank);
  p.pitch = clamp(p.pitch + (input.pitch || 0) * PLANE.pitchRate * authority * dt - p.pitch * 0.55 * dt * (input.pitch ? 0 : 1), -PLANE.maxPitch, PLANE.maxPitch);
  p.heading += Math.sin(p.bank) * PLANE.turnPerBank * (p.speed / PLANE.cruiseSpeed) * dt;

  // Energy: thrust against drag, with flaps and gear costing speed.
  const drag = PLANE.idleDrag + PLANE.parasiteDrag * p.speed * p.speed * 0.02
    + p.flaps * PLANE.flapDrag * 10 + (p.gearDown ? PLANE.gearDrag * 10 : 0)
    + Math.abs(p.bank) * 0.011;
  const accel = p.throttle * 13.5 - drag * p.speed * 0.32 - p.pitch * 9.5;
  p.speed = clamp(p.speed + accel * dt, 6, PLANE.maxSpeed);

  // Vertical: lift follows speed over the stall, flaps lower the stall.
  const stallHere = PLANE.stallSpeed - p.flaps * 2.2;
  p.stalled = p.speed < stallHere && !p.onGround;
  let climb = (p.speed - stallHere) * PLANE.liftSlope + p.pitch * 7.5 - 2.1;
  if (p.stalled) { climb -= (stallHere - p.speed) * 0.85; p.pitch -= 0.35 * dt; }
  const ground = heightAt(p.x, p.y);
  if (p.altitude - ground < PLANE.groundEffectHeight && climb < 0) climb *= 0.62; // the flare cushion
  p.verticalSpeed = clamp(climb, PLANE.maxSink, PLANE.maxClimb);
  p.altitude += p.verticalSpeed * dt;

  // Wind: a steady push plus seeded gusts that grow with the mission number.
  const gust = gustAt(p.seed, p.elapsed) * p.wind;
  const windX = p.wind * 2.2 + gust * 3.1;
  const windY = gust * 1.7;
  p.x += (Math.sin(p.heading) * p.speed + windX) * dt;
  p.y += (-Math.cos(p.heading) * p.speed + windY) * dt;
  p.x = clamp(p.x, 60, WORLD.size - 60);
  p.y = clamp(p.y, 60, WORLD.size - 60);

  // Fuel burns with throttle; an empty tank is a gliding emergency, not a stop.
  p.fuel = Math.max(0, p.fuel - PLANE.fuelBurnFull * p.throttle * (dt / 60) * PLANE.tankLitres / 10);
  if (p.fuel <= 0) { p.throttleTarget = 0; p.throttle = Math.max(0, p.throttle - dt * 0.5); }

  // Contact with the ground: graded, never scripted.
  const surface = surfaceAt(p.x, p.y);
  if (p.altitude <= ground + 0.4) {
    p.altitude = ground + 0.4;
    const sink = -p.verticalSpeed;
    const bankDeg = Math.abs(p.bank) * 57.3;
    if (onRunway(p.x, p.y) && p.gearDown && sink < 9 && bankDeg < 14) {
      const rating = sink < 2.6 ? 'SMOOTH' : sink < 4.6 ? 'FIRM' : 'HARD';
      if (rating === 'HARD') { p.damage = Math.min(100, p.damage + 18); events |= EVENT_DAMAGE; }
      p.touchdown = { rating, sink, surface, speed: p.speed };
      p.landed = true; events |= EVENT_TOUCHDOWN;
    } else {
      const why = !p.gearDown ? 'gear up' : surface === 'water' ? 'ditched in the harbour' : sink >= 9 ? 'came down too hard' : bankDeg >= 14 ? 'a wing struck first' : `down on ${surface}`;
      p.touchdown = { rating: 'CRASH', sink, surface, speed: p.speed, why };
      p.damage = 100; p.crashed = true; events |= EVENT_CRASH;
    }
  }
  return events;
}

/** A scrape with a ring pylon or terrain while airborne costs damage. */
export function applyStrike(p, amount) {
  p.damage = Math.min(100, p.damage + amount);
  if (p.damage >= 100) { p.crashed = true; p.touchdown = { rating: 'CRASH', sink: 0, surface: 'air', speed: p.speed, why: 'the airframe gave up' }; return EVENT_CRASH; }
  return EVENT_DAMAGE;
}

export function compass(heading) {
  let deg = Math.round(((heading * 57.2958) % 360 + 360) % 360);
  return deg;
}
