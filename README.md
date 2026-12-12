# SKYWARDEN

A side-scrolling planet-defense arcade shooter that runs in the browser. Fly over a wrapping planet surface,
shoot down alien landers before they abduct the colonists, and survive mutants, bombers, swarms and a boss.
Runs on desktop and on phones (touch controls).

## Features

- Two visual styles, same gameplay:
  - **Classic**: flat 2D pixel art with generated sprites (default).
  - **Modern**: 3D look with bloom, nebula sky and parallax backdrop.
- Full enemy roster: landers, mutants, baiters, bombers, pods, swarmers, mines and a boss.
- Smart bombs, hyperspace, radar of the whole planet, wave progression.
- Procedurally generated sound effects (Web Audio).
- Three difficulty levels: Cadet, Pilot, Ace.
- Mobile friendly: touch controls and phone-sized HUD.

## Run it

It is a single `index.html` with no build step. Serve the folder over HTTP (the sprites do not load from
`file://`):

```bash
python3 -m http.server 8099
```

Then open http://localhost:8099. Three.js 0.160 loads from a CDN, so an internet connection is needed.

To play on a phone on the same network, serve with `--bind 0.0.0.0` and open `http://<your-computer-ip>:8099`.

## Controls

| Action | Keyboard |
| --- | --- |
| Move | Arrow keys or WASD |
| Fire | Space |
| Boost | Shift |
| Smart bomb | X |
| Hyperspace | H |
| Switch weapon | Q |
| Pause | Esc |
| Mute | M |
| Fullscreen | F |

On touch screens, on-screen controls appear automatically. Use **Settings > Fullscreen** to enter or exit
fullscreen, including from the pause menu. Fullscreen depends on browser support and may be unavailable on iPhone.

## Project layout

- `index.html`: the whole game (rendering, gameplay, audio, UI).
- `assets/skywarden/sprites/`: generated sprite sheets and their `manifest.json`.
- `DEVELOPMENT_STATE.md`: development log and design notes.
- `.dev/`: briefs and headless check scripts used during development.
