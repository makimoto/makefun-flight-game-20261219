# makefun-flight-game-20261219
[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/makimoto/makefun-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/makimoto/makefun-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Kite Harbour — Dawn Ring Post** — an original flight game in plain
Canvas 2D (no engine, no libraries, no network). You fly the Kite K-2, a
high-wing twin-tail mail plane, over a fictional island harbour at dawn:
patchwork fields, a river valley, a town, a lighthouse, and one honest
runway on the headland with PAPI lights and a painted 09.

Three sorties with different jobs:

1. **First Post** — six rings over the harbour in calm air, then land.
2. **Valley Mail** — eight valley rings in a crosswind, plus two mail
   drops that only score released low over the marked fields.
3. **Dusk Return** — ridge rings in gusts on a light tank, where the
   landing grade *is* the score.

The flight model rewards discipline: throttle against drag, a stall that
drops the nose, banked turns that cost speed, flaps and gear that cost
more, ground effect in the flare, fuel that burns with throttle, and
landings graded SMOOTH / FIRM / HARD / CRASH on sink rate, bank and
surface. Chase view by default, a full cockpit view (six lit analogue
gauges) on **V**. HUD always shows ALT / SPD / HDG.

Controls: Arrows or WASD fly · W/S (or Shift/Ctrl) throttle · G gear ·
F flaps · B brake · Space mail drop · V view · P pause · M mute · mouse
also flies (steer with the pointer, hold to add power). Sound is WebAudio
synth only — engine, wind, ring chime, stall horn, touchdown thud.

## Run it

Build the dossier (copies `game/` and `screenshots/` to the output dir):

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Then open `out/game/index.html` in a browser, or serve the folder:

```
node serve.ts            # serves ./game on http://127.0.0.1:8080 by default
```

Deterministic screenshot states for review: open the game with
`?shot=cover`, `?shot=cockpit`, `?shot=approach` or `?shot=landed`
(each accepts `&seed=7`); the frame is a real mid-sortie render and sets
`window.__shotReady` when settled.

## Layout

`game/src/` is split one job per file: `config` (tuning), `random`
(seeded gusts/cells), `terrain` (the archipelago as functions), `flight`
(the K-2 model), `missions` (sorties and scoring), `render-terrain`,
`render-aircraft`, `render-hud`, `audio`, `input`, `shots`, `main`.
