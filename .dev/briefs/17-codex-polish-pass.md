SKYWARDEN polish pass (Codex teammate). Read AGENTS.md first: its hard rules apply. Use the skills in
.agents/skills/ that fit each part (game-feel, level-design, game-ai, game-ui-ux, input-systems,
accessibility, frontend-design, threejs-*, performance-optimization).

Start by reviewing the current build (play it headless, read the wave/spawn code, TUNING, HUD, menus, touch
controls) and note the main problems you find. Then implement the pass below.

## Owner's request

- Enemy waves and difficulty: fix the constant enemy spawning that overwhelms players, especially at the
  start. Introduce distinct waves with a manageable first wave, a cap on active enemies, and a short breather
  after each wave is cleared. Increase pressure gradually through enemy count, spawn timing and enemy
  variety. Keep the fast side-scrolling action and arcade tension of the classic planet-defense genre, but
  with this game's own wave patterns and difficulty curve.
- Gameplay and controls: improve responsiveness and fine-tune movement and combat. On mobile, players must
  be able to move and fire comfortably without covering important parts of the playfield.
- Graphics and animations: make the visuals more cohesive and use animation to clarify what is happening,
  especially enemy arrivals (telegraph where/when they spawn), hits, and wave transitions.
- Menus: redesign with clearer navigation, consistent styling and a polished arcade look.
- In-game UI: reorganize the HUD and touch controls, mobile first. Keep essential info (including the
  current wave) easy to read while leaving as much playfield visible as possible.

## Constraints

- Both skins (Classic pixel and Modern 3D) get every change and must still play identically.
- Keep Cadet/Pilot/Ace; new tunables go in TUNING (wave table, active-enemy caps, breather time).
- Earlier tuning (abduction pacing, enemy fire) is documented in DEVELOPMENT_STATE.md; keep its intent unless
  your wave design replaces it, and say so.
- Do NOT run any git command; the orchestrator reviews and commits.
- Never play audio: headless browsers must use --mute-audio, and in any page set
  `__DR.Audio.muted=true; __DR.Audio.unlock=()=>{};` right after load.
- Do not read, copy or ship anything from assets/defender-1981/.
- No em dash characters anywhere (code, comments, docs).
- Put check scripts in .dev/ (e.g. .dev/r30-waves.js). Serve with
  `python3 -m http.server 8099 --bind 127.0.0.1`. Older scripts in .dev/ show the headless Playwright setup
  (swiftshader flags); Playwright may need installing somewhere under .dev/ or /tmp.

## Verify (report numbers)

1. Desktop 1280x720 and mobile 740x360 landscape plus 375x812 portrait: screenshots described, zero console
   errors, HUD and touch controls do not cover the ship's lane or the ground/colonists line.
2. Play through waves 1-4 headless on PILOT (and wave 1 on CADET), stepping `__DR.step(1/60)`:
   - wave 1: max simultaneous enemies, seconds until the first enemy shot and first abduction attempt
     (wave 1 must give time to learn the controls);
   - each wave: enemy count, peak active enemies, enemy types, duration, breather length between waves;
   - show the curve gets harder wave over wave.
3. Toggle skins mid-run both ways: no errors, same state.

At the end append a section to DEVELOPMENT_STATE.md (review findings, what changed, the wave table, test
results) and print a concise summary: what changed, what you tested with the numbers, known gaps.
