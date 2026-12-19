// The Kite K-2, drawn as layered polygons so it reads as a built aircraft:
// high wing, twin tail booms, a spinning prop with a blurred disc, navigation
// lights, and gear that is visibly up or down. The chase view banks and
// pitches the whole drawing; the cockpit view draws the panel instead.

import { PALETTE, VIEW } from './config.js';

function poly(ctx, pts, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}

/** Chase view: the aircraft large and centre-frame, about 40% up the screen. */
export function drawChaseAircraft(ctx, p, t) {
  const cx = VIEW.width / 2 - p.bank * 130;
  const cy = VIEW.height * 0.56 + p.pitch * 120;
  const s = 1.55; // overall scale of the drawing
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.bank * 0.85); ctx.scale(s, s * 0.68);
  // Main wing (high wing, slight dihedral drawn into the tips).
  poly(ctx, [[-150, -34], [-30, -46], [30, -46], [150, -34], [138, -22], [-138, -22]], '#d8543f');
  poly(ctx, [[-150, -34], [-30, -46], [30, -46], [150, -34], [146, -29], [-146, -29]], '#f0674f');
  // Fuselage.
  poly(ctx, [[-26, -48], [26, -48], [34, 6], [20, 44], [-20, 44], [-34, 6]], '#e9e4d6');
  poly(ctx, [[-26, -48], [0, -48], [6, 44], [-20, 44], [-34, 6]], '#f7f2e2');
  // Canopy with a dawn reflection.
  poly(ctx, [[-15, -38], [15, -38], [19, -8], [-19, -8]], '#2c4a63');
  poly(ctx, [[-11, -36], [2, -36], [4, -12], [-13, -12]], '#7fb2d9');
  // Nose and prop: hub plus a translucent blurred disc and two blade hints.
  poly(ctx, [[-20, -40], [20, -40], [13, -58], [-13, -58]], '#c8452c');
  ctx.save(); ctx.translate(0, -58); ctx.rotate(t * 41);
  ctx.fillStyle = 'rgba(30,30,34,0.85)';
  ctx.fillRect(-3, -34, 6, 68); ctx.fillRect(-34, -3, 68, 6);
  ctx.restore();
  ctx.fillStyle = 'rgba(220,225,230,0.20)';
  ctx.beginPath(); ctx.arc(0, -58, 37, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20242a'; ctx.beginPath(); ctx.arc(0, -58, 7, 0, Math.PI * 2); ctx.fill();
  // Twin tail booms and fins.
  poly(ctx, [[-104, 58], [-84, 58], [-78, 26], [-96, 26]], '#d8543f');
  poly(ctx, [[104, 58], [84, 58], [78, 26], [96, 26]], '#d8543f');
  poly(ctx, [[-100, 84], [-82, 84], [-84, 56], [-98, 56]], '#f0674f');
  poly(ctx, [[100, 84], [82, 84], [84, 56], [98, 56]], '#f0674f');
  poly(ctx, [[-100, 60], [100, 60], [92, 51], [-92, 51]], '#e9e4d6');
  // Gear: struts and wheels only when down; a clean belly when up.
  if (p.gearDown) {
    ctx.strokeStyle = '#3a4149'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-22, 30); ctx.lineTo(-30, 58); ctx.moveTo(22, 30); ctx.lineTo(30, 58); ctx.stroke();
    ctx.fillStyle = '#171a1e';
    ctx.beginPath(); ctx.arc(-31, 62, 10, 0, Math.PI * 2); ctx.arc(31, 62, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa4ae'; ctx.beginPath(); ctx.arc(-31, 62, 4, 0, Math.PI * 2); ctx.arc(31, 62, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Navigation lights: red left, green right, white tail — always lit.
  ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(-148, -28, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#40ff70'; ctx.beginPath(); ctx.arc(148, -28, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 58, 4, 0, Math.PI * 2); ctx.fill();
  // Stall buffet shake is applied by the caller through p.stalled.
  ctx.restore();
  if (p.stalled) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('STALL', cx, cy - 150);
  }
}

/** Cockpit view: frame, yoke and the horizon moving behind the panel. */
export function drawCockpitFrame(ctx, p) {
  const w = VIEW.width; const h = VIEW.height;
  ctx.fillStyle = '#141a21';
  // Side pillars and the top brow.
  ctx.fillRect(0, 0, 120, h); ctx.fillRect(w - 120, 0, 120, h); ctx.fillRect(0, 0, w, 64);
  ctx.beginPath(); ctx.moveTo(120, 64); ctx.lineTo(300, 210); ctx.lineTo(300, h); ctx.lineTo(120, h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w - 120, 64); ctx.lineTo(w - 300, 210); ctx.lineTo(w - 300, h); ctx.lineTo(w - 120, h); ctx.closePath(); ctx.fill();
  // Panel slab across the bottom.
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(240, h - 252, w - 480, 252);
  ctx.fillStyle = '#232f3d'; ctx.fillRect(240, h - 252, w - 480, 10);
  // Yoke, turning with the bank.
  ctx.save(); ctx.translate(w / 2, h - 66); ctx.rotate(p.bank * 0.9);
  ctx.strokeStyle = '#0c0f13'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(0, 0, 44, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, 8); ctx.lineTo(40, 8); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#0c0f13'; ctx.fillRect(w / 2 - 9, h - 66, 18, 66);
}
