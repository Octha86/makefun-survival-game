# Bertahan di Rimba — Make the Best Survival Game

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Octha86/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Octha86/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Entry for the make.fun bounty **“Make the best survival game”**
(https://make.fun/bounty/best-survival-game-20261130-2200) — $100 total,
50 places paid, 1st place $20, free entry. Deadline: Wed 2 Dec 2026, 06:00 WITA
(1 Dec 2026, 22:00 UTC).

Repo owner: **@Octha86** — this folder is ready to push to a new public repo
under Octha86 (MIT license). The repo itself has not been created yet;
that needs Iskandar's GitHub auth.

A complete, original survival game that plays offline in a desktop browser
from its own files. One self-contained HTML file — no libraries, no network
requests, no sound.

## How to run

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

Node 22+ is used by the entry program (`main.ts`); the game itself is plain
HTML/Canvas and needs no build step.

## How to play

You are Iskandar, a traveller stranded in the jungle. Gather, build a
campfire and a hut before nightfall, and survive until dawn on Day 4.

- **WASD / arrow keys** — walk
- **E** — gather wood / stone / berries from the nearest tree, bush or rock
- **B** — build: campfire first (3 wood + 2 stone), then a hut (4 wood + 2 stone)
- **F** — eat (restores hunger)
- **SPACE** — swing at a wolf
- **R** — restart

Win by surviving until dawn on Day 4. Lose if your health reaches zero.
Wolves are active at night; staying near a lit campfire slows them down,
and a hut restores health faster.

On screen: a day/night cycle with a clock and sun/moon indicator, health and
hunger bars, a wood/stone/food inventory, gatherable trees, berry bushes and
stones, a buildable campfire and hut, and wolves as the night threat.

## Files

- `game/index.html` — the whole game (single file, offline)
- `screenshots/` — 3–4 real screenshots of the game being played
  (the first by name is the cover)
- `main.ts` — make.fun entry program (Node 22, stdlib only); copies
  `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — vendored make.fun library, unchanged
- `serve.ts` — tiny local static server for development
- `LICENSE` — MIT

## License

MIT — see `LICENSE`.
