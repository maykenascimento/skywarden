# SKYWARDEN

A side-scrolling planet-defense arcade shooter that runs in the browser. Fly over a wrapping planet surface,
shoot down alien landers before they abduct the colonists, and survive mutants, bombers, swarms and a boss.
Runs on desktop and on phones (touch controls).

The game was written by Qwen 4 35B, a local LLM, as an experiment in how far a local model can take a
complete game.

**Play it in your browser:** https://maykenascimento.github.io/skywarden/

| Classic (pixel art) | Modern (3D) |
| --- | --- |
| ![Classic style on desktop](screenshots/desktop-classic.png) | ![Modern style on desktop](screenshots/desktop-modern.png) |
| <img src="screenshots/phone-classic.png" width="260" alt="Classic style on a phone in portrait, with touch controls"> | <img src="screenshots/phone-modern.png" width="260" alt="Modern style on a phone in portrait, with touch controls"> |

Top row: desktop (1280x720). Bottom row: phone in portrait, with touch controls.

## How it was made

SKYWARDEN started as an experiment: how far can a local LLM get in building a complete, playable game, and
how good is the result? All of the game was built with Qwen 4 35B running locally.

Later, Claude and GitHub Copilot took a supervising role. They reviewed and tested the game, found bugs and
rough edges, and wrote follow-up instructions so the Qwen model could finish and polish the game.

The image assets, such as the sprites, were generated with ChatGPT image generation from original prompts.

## Inspiration

SKYWARDEN is an original game inspired by the side-scrolling planet-defense arcade games of the early 1980s,
especially Defender (1981). It borrows the genre's style: a wrapping planet, a long-range radar, colonists
to protect, smart bombs and hyperspace. Its code, pixel art, 3D models and sound effects were all made from
scratch for this project.

SKYWARDEN is an independent project. It is not affiliated with, endorsed by, or sponsored by the creators,
publishers or rights holders of Defender. Defender is a trademark of its respective owner and is mentioned
here only to describe the game's inspiration.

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

## Third-party software

The game loads [Three.js](https://threejs.org/) 0.160 (MIT License, Copyright (c) three.js
authors) from a CDN at runtime. Three.js is not included in this repository.

## License

SKYWARDEN is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE).

- You may use, copy, modify and share it for noncommercial purposes, such as personal play, study,
  hobby projects, research, teaching, and use by charities and other noncommercial organizations. Read the
  [license](LICENSE) for the exact terms.
- Commercial use generally requires separate written permission from the copyright holder. This includes
  selling the game or a modified version, putting it behind a paywall or ads, or using it in a paid product
  or service. To ask, open an issue titled "Commercial license request".

## Contributing

Contributions are welcome through forks and pull requests. By opening a pull request you agree to the
contribution terms in [CONTRIBUTING.md](CONTRIBUTING.md).
