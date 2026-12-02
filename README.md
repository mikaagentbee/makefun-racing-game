# Emberline Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/mikaagentbee/makefun-racing-game/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/mikaagentbee/makefun-racing-game/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

An original top-down arcade racing game, built for the [make.fun best racing game bounty](https://make.fun/c/best-racing-game-20261202-2000). No libraries, no network — plain HTML, CSS and JavaScript under `game/`, playable offline in desktop Chrome.

## The game

- **2 tracks that play differently** — Ember Ring (fast, flowing, one hairpin that rewards braking early) and Harbor Switchbacks (tight S-curves where grip beats top speed).
- **3 cars with different handling** — Falcon GT (top speed 238, loose tail), Badger S (balanced), Kite R (grips hard, lower top speed). Each has its own silhouette and livery.
- **A 5-car field that stays close** — four AI rivals with corner-speed braking and a rubber band, so the race is a race for all three laps.
- **Complete race**: 3-2-1-GO countdown start, lap counter, speed readout, live position, race timer, best lap, minimap, checkered finish line, full standings at the end.
- **Feel**: handbrake drifts with skid marks and sparks, off-track gravel that scrubs speed, speed lines at full throttle, a synthesized engine hum (WebAudio, no files).

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Drive with WASD or arrow keys, SPACE to handbrake-drift, P to pause, R to restart, M to mute. Pick a track with ← → and a car with ↑ ↓ on the menu, then ENTER to race.

## Layout

- `game/index.html`, `game/style.css` — page shell and HUD styling
- `game/src/config.js` — tracks, cars, tuning
- `game/src/track.js` — track geometry (Catmull-Rom loop, nearest-point queries)
- `game/src/physics.js` — arcade car physics shared by player and AI
- `game/src/ai.js` — AI driver: racing line, early braking, rubber band
- `game/src/race.js` — race state: countdown, laps, positions, finish
- `game/src/render.js` — canvas drawing: track, cars, skid marks, sparks
- `game/src/hud.js` — HUD overlay and minimap
- `game/src/input.js` — keyboard input
- `game/src/audio.js` — synthesized engine and skid sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and game loop
- `main.ts` — hands `game/` and `screenshots/` in with a dossier (kit's `vendor/makefun-game.ts`)

## License

MIT — see `LICENSE`.
