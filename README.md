# ASHENVALE — Survive the Last Light

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/top234/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/top234/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Wren, a forager, is stranded in the ash valley and must survive **3 days** until the dawn rescue. A top-down 2D survival game drawn entirely in hand-coded vector canvas art — no external assets, no network requests, all sound and music synthesised live with WebAudio.

## How to play

- **WASD / arrow keys** — move. **Shift** — run (uses Stamina).
- **E** — gather: chop a pine (3 hits = +3 Wood), mine stone (+2 Stone), pick berries (+2 Berry), gather fiber, pick mushrooms.
- **Space** — swing the stone axe. Two hits drive off a wolf.
- **B** — build menu, then **1–4** (or click): Campfire (5 Wood + 3 Stone), Shelter (8 Wood + 4 Fiber), Spikes (4 Wood + 2 Stone), Torch (2 Wood + 1 Fiber).
- **F** — eat a berry (+25 Hunger). **C** — cook at a campfire (roasted berry +50, cooked mushroom +30). Raw mushrooms feed you but hurt you.
- **T** — sleep in a shelter at night: skip the night and heal +30 Health (once per night).
- **P** — pause. **M** — mute. **R** — restart. Mouse works for menu buttons and starting.

## Survive

- One day is 75 seconds of daylight + 45 seconds of night. At night wolves come (2–3), telegraph with a crouch, a growl and a "!" before they lunge; one bite is −15 Health. Wolves keep away from campfire light and a lit torch, and spikes hurt them.
- Hunger drains constantly; at 0, Health drains slowly. Resting near a campfire with Hunger above 50 heals you slowly.
- Score: days survived, resources gathered, wolves driven off, buildings raised. Win by surviving all 3 days — **"YOU SURVIVED THE VALE"**. Lose at 0 Health. Your best days and score are saved on the title screen.

## Run it

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) or run `MAKEFUN_OUTPUT_DIR=out node main.ts` to produce the submission bundle.
