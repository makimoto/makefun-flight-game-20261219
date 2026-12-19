// KITE HARBOUR — Dawn Ring Post: the game loop and screens.
// Title -> briefing -> fly the sortie -> touchdown report -> next sortie.
// Rendering is split across render-terrain / render-aircraft / render-hud;
// this file only owns state, timing and the order things are drawn in.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { EVENT_CRASH, EVENT_DROP, EVENT_RING, EVENT_TOUCHDOWN, newPlane, stepPlane } from './flight.js';
import { finishScore, nextRingLabel, startMission, updateMission } from './missions.js';
import { drawDropTarget, drawRing, drawTerrain } from './render-terrain.js';
import { drawChaseAircraft, drawCockpitFrame } from './render-aircraft.js';
import { drawBanner, drawGauges, drawHud, drawInstrumentStrip } from './render-hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

let screen = 'title'; // title | brief | play | complete | crash
let view = 'chase';
let mission = startMission(0);
let plane = newPlane(mission);
let campaignScore = 0;
let message = '';
let messageUntil = 0;
let paused = false;
let last = performance.now();
let elapsed = 0;

function beginSortie(index) {
  mission = startMission(index);
  mission.seed += seed * 0; // campaign seeds are fixed per sortie by design
  plane = newPlane(mission);
  view = 'chase'; paused = false;
  screen = 'brief';
}

function say(text, seconds = 3.4) { message = text; messageUntil = elapsed + seconds; }

function render(t) {
  drawTerrain(ctx, plane, mission.sky);
  // Rings: the next one bright, the rest dimmer; drop targets while undone.
  mission.rings.forEach((ring, i) => { if (!ring.done) drawRing(ctx, plane, ring, i === mission.ringIndex, t); });
  mission.drops.forEach((d) => { if (!d.done) drawDropTarget(ctx, plane, d); });
  if (view === 'cockpit' && screen !== 'title') {
    drawCockpitFrame(ctx, plane);
    drawGauges(ctx, plane, VIEW.width / 2, VIEW.height - 158, 40);
  } else {
    if (plane.stalled) { ctx.save(); ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5); }
    drawChaseAircraft(ctx, plane, t);
    if (plane.stalled) ctx.restore();
    drawInstrumentStrip(ctx, plane);
  }
  drawHud(ctx, plane, mission, elapsed < messageUntil ? message : nextRingLabel(mission), view === 'cockpit' ? VIEW.height - 46 : VIEW.height - 196);

  if (screen === 'title') {
    drawBanner(ctx, 'KITE HARBOUR — DAWN RING POST', [
      'Fly the mail in the Kite K-2: rings, drops, and a landing that counts.',
      'Arrows/WASD fly · W/S throttle · G gear · F flaps · Space drop',
      'V cockpit view · P pause · M mute · Mouse also flies',
      'Press ENTER to fly Sortie 1',
    ]);
  } else if (screen === 'brief') {
    drawBanner(ctx, mission.code, [mission.brief, `Wind ${Math.round(mission.wind * 10)}/10 · Fuel ${mission.fuel} L · Rings ${mission.rings.length}`, 'Press ENTER to take off']);
  } else if (screen === 'complete') {
    const total = finishScore(mission, plane);
    drawBanner(ctx, `TOUCHDOWN — ${plane.touchdown.rating} · SORTIE COMPLETE`, [
      `Rings & drops ${mission.score} · Fuel bonus ${Math.round(plane.fuel * 2)} · Hull ${Math.round(plane.damage * -3)}`,
      `Sortie score ${total} · Campaign ${campaignScore + total}`,
      mission.index < 2 ? 'Press ENTER for the next sortie' : 'Press ENTER — campaign complete, free flight awaits',
    ]);
  } else if (screen === 'crash') {
    drawBanner(ctx, 'DOWN — SORTIE FAILED', [
      `The Kite came down: ${plane.touchdown ? plane.touchdown.why : 'lost'}.`,
      `Score kept: ${mission.score} · Press ENTER to refly this sortie`,
    ]);
  } else if (paused) {
    drawBanner(ctx, 'PAUSED', ['Arrows/WASD fly · W/S throttle · G gear · F flaps · B brake', 'Space mail drop · V view · M mute · P resume']);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; elapsed += dt;
  const inp = input.read();
  if (inp.toggleMute) audio.toggleMute();
  if (inp.toggleView) view = view === 'chase' ? 'cockpit' : 'chase';
  if (inp.togglePause && screen === 'play') paused = !paused;

  if (screen === 'title' && inp.confirm) { audio.unlock(); beginSortie(0); }
  else if (screen === 'brief' && inp.confirm) { screen = 'play'; say(mission.code, 2.5); }
  else if (screen === 'complete' && inp.confirm) {
    campaignScore += finishScore(mission, plane);
    if (mission.index < 2) beginSortie(mission.index + 1);
    else { campaignScore = 0; beginSortie(0); }
  } else if (screen === 'crash' && inp.confirm) beginSortie(mission.index);
  else if (screen === 'play' && !paused) {
    const before = { rings: mission.ringIndex, drops: mission.drops.filter((d) => d.done).length };
    let events = stepPlane(plane, inp, dt);
    events = updateMission(mission, plane, events, inp.drop);
    if ((events & EVENT_RING) && mission.ringIndex !== before.rings) { audio.ring(); say(`Ring ${mission.ringIndex}/${mission.rings.length} — +points`, 2); }
    if (events & EVENT_DROP) { audio.drop(); say('Mail away — scored!', 2.4); }
    if (inp.drop) audio.drop();
    if (events & EVENT_TOUCHDOWN) { audio.touchdown(); screen = 'complete'; }
    if (events & EVENT_CRASH) { audio.crash(); screen = 'crash'; }
    audio.update(plane);
  }
  render(elapsed);
  requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=<name> freezes a real mid-sortie frame.
if (params.has('shot')) {
  const staged = stageShot(params.get('shot'));
  mission = staged.mission; plane = staged.plane; view = staged.view; screen = staged.screen;
  render(1.25);
  window.__shotState = { shot: params.get('shot'), screen, view, rings: mission.ringIndex, score: mission.score };
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
