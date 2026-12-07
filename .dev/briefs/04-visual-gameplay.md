Fix these bugs in /workspace/index.html (SKYWARDEN, single-file Three.js game). They were found by playing
at 60 fps in a real desktop browser (1298x907 window) and reported by the owner. Read
/workspace/DEVELOPMENT_STATE.md first.

Goal for the feel: a classic side-scrolling planet-defense shooter. Shots must be obvious long bright
streaks, enemies must always be reachable and killable, waves must always be clearable.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Targeted edits; keep the rx()/dxw() world-wrap rule from D19 for anything you position.
- Short headless checks only (no soak). Append fixes to DEVELOPMENT_STATE.md (next D-numbers).
- End with a short summary: per bug, the functions changed and the numbers you measured.

## B8 - Player shots and enemy bullets are almost invisible
WEAPONS pulse laser: `len:38, thick:1.7` world units. With the current camera that is about 1 px thick and
~35 px long on screen, over a busy nebula background. Enemy bullets (`emesh`, sphere r=7) are also tiny.
Fix (`Bullets.update` instance scaling and the WEAPONS table):
- Player laser = long bright streak: at least 4 px thick and 160+ px long on screen at 1280x720,
  stretching from the muzzle as it travels (length grows with distance flown up to a cap), white core with
  the weapon colour around it (e.g. two instanced layers: thin white core + wider coloured glow, additive).
- Compute sizes from world-units-per-pixel of the current camera (`CamFrame`/CAM_Z/FOV/viewport height)
  so they look the same at any window size.
- Enemy bullets: at least 8 px diameter on screen, bright core, slow pulse so they read against the sky.
Check: screenshot while firing; measure the projected length/thickness of one bullet.

## B9 - Enemies get stuck (underground, never die, wave cannot end)
Observed via __DR.Game.enemies: landers in state `grab` with `vx=0, vy=70` sink below the ground and stay
there forever (y went 173 -> 139 -> ... -> -72 -> -80 and stopped; state still `grab` after many seconds).
Fix in `EnemySys.update` (lander states seek/grab/ascend):
- In `grab`, never go below `Terrain.height(e.x)+30`; if the target colonist is gone, already carried,
  abducted by another enemy, or the grab has lasted more than ~3 s, return to `seek`.
- Generic safety net for every non-turret enemy each frame: if y < terrain height, push it above the ground
  and return it to its default chase state; if its state has not changed for > 10 s, retarget.
- Make sure enemies can never sit permanently outside the playable band (ground..PLAY_H).
Check: run wave 1 for ~60 s of game time with forced dt if needed; no enemy below ground or stuck in one
state > 10 s; kill all enemies and confirm the wave completes.

## B10 - Ground and mountain layers end on screen ("clipped") while scrolling
`World.terrainMeshes` (main ground z=0, mid ridge z=-780, far ridge z=-1900) each span exactly one world
tile (x -3600..3600) and only ONE copy is drawn, placed at `Math.round(camX/WORLD_W)*WORLD_W`. Because of
perspective the far layers show a much wider x-range than the play plane, so their ends become visible;
near the tile half-boundary even the main ground ends on screen.
Fix: draw each terrain/background ridge 3 times (offsets -WORLD_W, 0, +WORLD_W) sharing the same geometry
and material (or use a wider periodic geometry), and keep the parallax offsets consistent so the copies meet
seamlessly. Check: for camX from 0 to 7200 in steps of 100, project the left/right screen edges onto each
layer's z-plane and assert that x-range is covered by drawn geometry; plus 2 screenshots near camX=3600 and
near camX=0.

## B11 - Ship, enemies and colonists are too small to read
At 1298 px window width the ship is ~20 px wide; enemies and colonists are similar or smaller, which also
makes the game unplayable on a phone. Scale meshes so the ship is about 3.5-4% of viewport width
(~48 px at 1280), enemies ~3%, colonists clearly visible (~14 px tall). Scale collision radii (`ETYPES.r`,
player radius, colonist pick-up radius) by the same factor so hits still match what is drawn.
