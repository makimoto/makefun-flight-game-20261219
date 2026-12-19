// Pseudo-3D terrain: the chart is drawn as projected ground strips, nearer
// rows wider and lower, with haze bands between distance layers so the dawn
// light reads as depth. Everything is a flat-shaded polygon in one palette.

import { PALETTE, VIEW, WORLD } from './config.js';
import { heightAt, project, runwayFrame, surfaceAt } from './terrain.js';

const ROWS = [14, 26, 42, 64, 94, 132, 180, 240, 315, 410, 530, 690, 900, 1180, 1550, 2050, 2700];
const COLS = [-2600, -1950, -1450, -1050, -720, -470, -280, -130, 0, 130, 280, 470, 720, 1050, 1450, 1950, 2600];

const SURFACE_COLOR = {
  water: PALETTE.sea, sand: PALETTE.sand, fieldA: PALETTE.fieldA, fieldB: PALETTE.fieldB,
  fieldC: PALETTE.fieldC, forest: PALETTE.forest, rock: PALETTE.rock, town: PALETTE.town, runway: PALETTE.runway,
};

function skyColors(sky) {
  if (sky === 'dusk') return ['#3a3560', '#a05a78', '#f79d5c'];
  if (sky === 'morning') return ['#3d6ea8', '#8fb8dd', '#ffe3ae'];
  return [PALETTE.skyTop, PALETTE.skyMid, PALETTE.dawn];
}

export function drawSky(ctx, state, sky) {
  const [top, mid, low] = skyColors(sky);
  const horizon = VIEW.horizonBase - state.pitch * 340 - state.bank * 26;
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 130);
  g.addColorStop(0, top); g.addColorStop(0.62, mid); g.addColorStop(1, low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, horizon + 130);
  // The low sun, slightly left of the nose, with two haze bars.
  const sunX = VIEW.width * 0.38 - state.bank * 120;
  const sunY = horizon - 58;
  const rg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  rg.addColorStop(0, PALETTE.dawnHot); rg.addColorStop(0.35, PALETTE.dawn); rg.addColorStop(1, 'rgba(247,178,103,0)');
  ctx.fillStyle = rg; ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = PALETTE.dawnHot;
  ctx.beginPath(); ctx.arc(sunX, sunY, 25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.fillRect(0, horizon - 16, VIEW.width, 5); ctx.fillRect(0, horizon + 26, VIEW.width, 7);
  return horizon;
}

function groundPoint(state, fwd, right) {
  const sinH = Math.sin(state.heading); const cosH = Math.cos(state.heading);
  const wx = state.x + sinH * fwd + cosH * right;
  const wy = state.y - cosH * fwd + sinH * right;
  return { wx, wy };
}

export function drawTerrain(ctx, state, sky) {
  const horizon = drawSky(ctx, state, sky);
  ctx.fillStyle = PALETTE.seaDeep; ctx.fillRect(0, horizon, VIEW.width, VIEW.height - horizon);
  // Far-to-near strips; each cell is coloured by the surface at its centre.
  for (let r = ROWS.length - 2; r >= 0; r -= 1) {
    const f0 = ROWS[r]; const f1 = ROWS[r + 1];
    for (let c = 0; c < COLS.length - 1; c += 1) {
      const corners = [];
      let ok = true;
      for (const [f, side] of [[f0, COLS[c]], [f0, COLS[c + 1]], [f1, COLS[c + 1]], [f1, COLS[c]]]) {
        const { wx, wy } = groundPoint(state, f, side);
        const pt = project(state, wx, wy, heightAt(wx, wy), VIEW);
        if (!pt) { ok = false; break; }
        corners.push(pt);
      }
      if (!ok) continue;
      const mid = groundPoint(state, (f0 + f1) / 2, (COLS[c] + COLS[c + 1]) / 2);
      const surf = surfaceAt(mid.wx, mid.wy);
      let color = SURFACE_COLOR[surf];
      // Water sparkle near the sun line, and runway cells stay crisp.
      if (surf === 'water' && ((mid.wx + mid.wy) % 640) < 90 && f0 < 700) color = '#3d84a6';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath(); ctx.fill();
      if (f0 < 420 && surf !== 'water') { ctx.strokeStyle = 'rgba(20,30,20,0.16)'; ctx.stroke(); }
    }
    // Haze band between distance layers.
    if (r % 3 === 0) { ctx.fillStyle = 'rgba(230,225,215,0.055)'; ctx.fillRect(0, horizon + r * 9, VIEW.width, 26); }
  }
  drawRunwayDetails(ctx, state);
  drawLandmarks(ctx, state);
}

function drawRunwayDetails(ctx, state) {
  const R = WORLD.runway;
  // The surface is drawn in segments along the centreline, so the part of
  // the runway behind the camera (the landed frame) never voids the rest.
  ctx.fillStyle = PALETTE.runway;
  for (let u = -R.length / 2; u < R.length / 2; u += 30) {
    const quad = [];
    let ok = true;
    for (const [uu, v] of [[u, -R.width / 2], [u, R.width / 2], [u + 30, R.width / 2], [u + 30, -R.width / 2]]) {
      const wx = R.x + Math.cos(R.heading) * uu - Math.sin(R.heading) * v;
      const wy = R.y + Math.sin(R.heading) * uu + Math.cos(R.heading) * v;
      const pt = project(state, wx, wy, 9, VIEW);
      if (!pt) { ok = false; break; }
      quad.push(pt);
    }
    if (!ok) continue;
    ctx.beginPath(); ctx.moveTo(quad[0].x, quad[0].y);
    for (let i = 1; i < 4; i += 1) ctx.lineTo(quad[i].x, quad[i].y);
    ctx.closePath(); ctx.fill();
  }
  // Centreline dashes and threshold bars, projected segment by segment.
  ctx.strokeStyle = PALETTE.white; ctx.lineWidth = 3;
  for (let u = -R.length / 2 + 40; u < R.length / 2 - 40; u += 62) {
    const a = project(state, R.x + Math.cos(R.heading) * u, R.y + Math.sin(R.heading) * u, 9.4, VIEW);
    const b = project(state, R.x + Math.cos(R.heading) * (u + 30), R.y + Math.sin(R.heading) * (u + 30), 9.4, VIEW);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // PAPI lights beside the near threshold: two white, two red on the slope.
  const near = project(state, R.x - Math.cos(R.heading) * R.length / 2, R.y - Math.sin(R.heading) * R.length / 2, 10, VIEW);
  if (near && near.depth < 1600) {
    const cols = ['#ffffff', '#ffffff', '#e5484d', '#e5484d'];
    cols.forEach((col, i) => {
      ctx.fillStyle = col; ctx.beginPath();
      ctx.arc(near.x + (i - 1.5) * Math.max(6, near.scale * 9), near.y - 2, Math.max(2.5, near.scale * 4), 0, Math.PI * 2); ctx.fill();
    });
  }
  // Runway number, big enough to read on approach.
  const mid = project(state, R.x - Math.cos(R.heading) * (R.length / 2 - 55), R.y - Math.sin(R.heading) * (R.length / 2 - 55), 9.4, VIEW);
  if (mid && mid.depth < 900) {
    ctx.save(); ctx.translate(mid.x, mid.y); ctx.rotate(R.heading - state.heading);
    ctx.fillStyle = PALETTE.white; ctx.font = `bold ${Math.max(14, mid.scale * 26)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText('09', 0, 0); ctx.restore();
  }
}

function drawLandmarks(ctx, state) {
  // Lighthouse: a striped tower on the harbour point, lit at dawn and dusk.
  const L = WORLD.lighthouse;
  const base = project(state, L.x, L.y, heightAt(L.x, L.y), VIEW);
  if (base && base.depth < 2600) {
    const h = Math.max(10, base.scale * 46);
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(base.x - h * 0.11, base.y - h, h * 0.22, h);
    ctx.fillStyle = PALETTE.roof; ctx.fillRect(base.x - h * 0.11, base.y - h * 0.72, h * 0.22, h * 0.16);
    ctx.fillStyle = PALETTE.amber; ctx.beginPath(); ctx.arc(base.x, base.y - h - 3, Math.max(2, h * 0.09), 0, Math.PI * 2); ctx.fill();
  }
  // Town rooftops near the harbour: little gabled blocks at one anchor.
  const T = WORLD.town;
  for (let i = 0; i < 9; i += 1) {
    const wx = T.x + (i % 3 - 1) * 85; const wy = T.y + Math.floor(i / 3 - 1) * 85;
    const pt = project(state, wx, wy, heightAt(wx, wy), VIEW);
    if (!pt || pt.depth > 2200) continue;
    const s = Math.max(3, pt.scale * 26);
    ctx.fillStyle = '#ddd2ba'; ctx.fillRect(pt.x - s / 2, pt.y - s * 0.7, s, s * 0.7);
    ctx.fillStyle = PALETTE.roof; ctx.beginPath(); ctx.moveTo(pt.x - s * 0.6, pt.y - s * 0.7); ctx.lineTo(pt.x, pt.y - s * 1.12); ctx.lineTo(pt.x + s * 0.6, pt.y - s * 0.7); ctx.closePath(); ctx.fill();
  }
}

/** A glowing target ring, drawn as a projected ellipse with a soft halo. */
export function drawRing(ctx, state, ring, isNext, t) {
  const pt = project(state, ring.x, ring.y, ring.alt, VIEW);
  if (!pt || pt.depth > 3400) return;
  const rx = Math.max(10, pt.scale * 78);
  const ry = rx * 0.62;
  const pulse = 1 + Math.sin(t * 3.2) * 0.045;
  ctx.save(); ctx.translate(pt.x, pt.y);
  ctx.strokeStyle = PALETTE.ringGlow; ctx.lineWidth = Math.max(6, rx * 0.22);
  ctx.beginPath(); ctx.ellipse(0, 0, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = isNext ? PALETTE.ring : 'rgba(255,210,63,0.55)';
  ctx.lineWidth = Math.max(3, rx * 0.09);
  ctx.beginPath(); ctx.ellipse(0, 0, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  if (isNext) { ctx.fillStyle = PALETTE.ring; ctx.font = `bold ${Math.max(13, rx * 0.24)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('NEXT', 0, -ry - 10); }
  ctx.restore();
}

/** The mail-drop target: a painted circle and a flag on the field. */
export function drawDropTarget(ctx, state, drop) {
  const pt = project(state, drop.x, drop.y, heightAt(drop.x, drop.y) + 1, VIEW);
  if (!pt || pt.depth > 2400) return;
  const r = Math.max(7, pt.scale * 55);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.danger; ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r * 0.45, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.danger; ctx.fillRect(pt.x, pt.y - r * 1.5, r * 0.1, r * 1.5);
  ctx.beginPath(); ctx.moveTo(pt.x + r * 0.1, pt.y - r * 1.5); ctx.lineTo(pt.x + r * 0.75, pt.y - r * 1.28); ctx.lineTo(pt.x + r * 0.1, pt.y - r * 1.06); ctx.closePath(); ctx.fill();
}

export function frameOfRunway(state) { return runwayFrame(state.x, state.y); }
