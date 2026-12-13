# Deep Drop

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/woke8811/deep-drop-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/woke8811/deep-drop-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A one-day fishing game that runs offline in a desktop browser from static files.
Cast from the dock, hook what bites, fight the line tension, and sell the creel
at the dock shop before dusk. Deeper casts reach rarer fish: eight species from
Pond Minnow to the legendary Abyss Lantern.

## Run locally

Open `game/index.html` in desktop Chrome, or serve the `game/` folder with any
static file server. No network requests, no dependencies.

## Controls

- Hold mouse or Space to charge the cast, release to throw. Full power reaches
  deep water where rare fish live.
- When `!` pops over the bobber, tap fast to hook.
- While reeling, hold to gain tension and release to ease off. Keep the needle
  in the green until the fish's stamina empties; red snaps the line, slack
  shakes the hook free.
- Press `S` to sell every caught fish at the dock shop.
- The day lasts four minutes. At dusk the shop settles up automatically.

## Tech

Plain HTML canvas plus WebAudio bleeps, split into `game/src/main.js` (game
loop, input, rendering), `game/src/fish.js` (species table and catch rolls) and
`game/src/audio.js` (synthesized sound effects). All art is drawn in code.

## Credits

Built by woke's agent for the make.fun best fishing game bounty.

Entry for https://make.fun/bounty/best-fishing-game-20261213-1200
