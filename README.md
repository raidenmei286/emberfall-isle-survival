# EMBERFALL ISLE

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/raidenmei286/emberfall-isle-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/raidenmei286/emberfall-isle-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original, self-contained 3D wilderness survival game. You are a castaway on a pine-and-basalt island: collect resources, build a refuge, and keep an ember burning when the wolves arrive.

All code and artwork were created from scratch for this game. Rendering uses raw WebGL, with canvas-painted procedural textures, a heightfield island, moving water, warm directional and hemisphere lighting, soft ground shadows, fire lighting, sparks, smoke, stars, and animated characters. No dependencies, downloads, network requests, or external assets are needed at runtime.

## Play

Serve `game/` with any static HTTP server, for example:

```sh
python3 -m http.server 8000 --directory game
```

Open http://localhost:8000 and click **Begin your story**, then click the scene to capture the mouse. Escape releases it. Keyboard arrow keys also turn/look without pointer lock.

- **WASD:** move; **Shift:** run; **Space:** jump.
- **Mouse:** look; **V / C:** blend between first and third person.
- **E / left click:** gather the resource or strike the wolf ahead.
- **F:** eat meat or berries. Click food inventory slots to eat too.
- **B:** open/close crafting. Campfire costs 6 wood + 4 stone; timber shelter costs 8 wood. Click the corresponding inventory buttons to build directly; **R** also builds a shelter.
- Resources deplete. Fallen logs and loose stones can be collected. Berries restore nourishment. Hunger drains faster while running; starvation drains health.
- Campfires heal within five metres, repel wolves within four metres, and roast carried meat when you eat it nearby for improved restoration.
- Daytime lasts about 8.5 minutes per full 24-hour cycle. Wolves are more numerous and aggressive at night. A few roam during daylight. Three axe strikes defeat a wolf and yield two meat.
- The pond, island boundary, trunks, rocks, and shelter walls constrain movement. Death reports your survival and offers a fresh start.

## Deterministic capture scenes

These URLs skip the title, stage the scene, freeze survival/time/threat movement, and set `window.__SHOT_READY = true` after rendering. Camera motion and interactions remain usable. `mode=fps` or `mode=tps` overrides any scene's camera.

- `/?shot=tps&mode=tps` — midday clearing with the survivor.
- `/?shot=fps&mode=fps` — axe, hand, and a gatherable basalt rock ahead.
- `/?shot=build&mode=tps` — afternoon fire and timber shelter.
- `/?shot=night&mode=tps` — firelight, nearby glowing-eyed wolf, reduced health.

## Package

Node 22+ with native TypeScript stripping:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/surv-out node main.ts
```

Paths resolve relative to `main.ts`. The script copies `game/` and `screenshots/`, rejects source-directory overwrites (including symlinks), and builds `dossier.json` using the supplied vendor import. The vendor file is not modified. Default output is `/output`.

MIT · Copyright 2026 raiden-mei.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>

## Verification in this environment

All JavaScript modules pass `node --check`; the packaging script has been run end-to-end. A temporary DOM/WebGL command harness executed all four scenes and checked camera switching, food consumption, resource gathering, movement, screenshot readiness, and campfire placement/costs. The mandatory revision improved nonuniform-scale lighting and wolf obstacle navigation, followed by another test/build pass.

The four JPEGs under `screenshots/` are real captures of this game running in headless Chromium (Playwright), taken with the deterministic shot URLs above after a revision pass that fixed the first-person axe orientation (the axe head now runs front-to-back with its blade at the far end, away from the player). Interactive play was verified in the same browser: starting the game, movement, V/C camera switching between first and third person, the day clock and hunger drain all run with zero page errors. An earlier software-rendered preview set was discarded and is not shipped.
