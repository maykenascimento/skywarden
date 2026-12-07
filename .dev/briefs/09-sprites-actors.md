Add an optional pixel-art sprite skin to /workspace/index.html (SKYWARDEN). This is part 1 of 2: the sprite
system, the visual setting, and the actors (player + enemies + colonists). Part 2 (mines, pickups, bursts, HUD
icons) comes in a later session, so build the system so part 2 can plug in easily.
Read /workspace/DEVELOPMENT_STATE.md first.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Use ONLY the files in /workspace/assets/skywarden/sprites/animations/. Never reference anything in
  /workspace/assets/defender-1981/ (reference material only, must not ship). Do not add any name, text or
  credit of another game to the UI.
- Keep gameplay, controls, collision radii, scoring, audio, FX timing and the D19 rx()/dxw() wrap rule unchanged.
- Runtime URLs are page-relative: `assets/skywarden/sprites/animations/<file>`. Load the manifest with
  `fetch('assets/skywarden/sprites/animations/manifest.json')`.
- Short headless checks only. Append a section to DEVELOPMENT_STATE.md. End with a summary: changed files and
  every check you ran with its result.

## Sprite system
- manifest.json gives per sprite: file, frameSize {width,height}, framesPerRow (8), framesPerSecond, loop,
  rows (e.g. ["right","left"] or ["default"]), origin {x,y} in cell pixels. Sheets are 8 cells per row, no gaps.
- Load each sheet as a THREE texture with NearestFilter (mag+min), no mipmaps, SRGB colour space.
- Render each sprite as a camera-facing textured quad (Sprite or Plane with alphaTest/transparent) whose UVs
  select the current cell; offset the quad so the manifest origin lands on the entity position. Size the quad
  from the existing ArtScale/pixel-per-unit logic so the sprite is about the same on-screen size as the current
  mesh (ship ~3.75% of viewport width etc.).
- Animation state is per entity (own time/frame), independent of others.
- If a PNG fails to load (or the manifest fetch fails), that entity keeps its existing 3D mesh. No errors thrown.

## Visual setting (reversible)
- In the SETTINGS panel add a row "VISUALS" with two segmented buttons: "GENERATED SPRITES" and "EXISTING VISUALS"
  (same style as qSeg). Default GENERATED SPRITES; persist in the existing Store settings (try/catch storage).
- Keep the current mesh code intact. Switching just toggles visibility between each entity's existing mesh and
  its sprite (create sprites lazily per entity, attach next to the mesh, sync position each frame). Switching must
  work mid-run from the pause menu's SETTINGS without resetting score, wave, lives, enemies or positions.

## Assignments (part 1)
1. player-ship.png -> Player, in gameplay and in the title attract demo. Loop the bank/engine animation; row
   "right" or "left" from Player.dir.
2. humanoid.png -> colonists (Humanoid). Play the walk cycle only while walking on the ground (anchored at the
   feet, origin is the foot baseline); hold one frame while idle, falling, floating, abducted or carried; row from
   walking direction.
3. lander.png -> ETYPES `lander`. Hover frames (first half of the row) in flight; extended-claw frames (second half)
   during its existing `grab` state and while carrying a colonist.
4. mutant.png -> `mutant`. Loop while moving.
5. bomber.png -> `bomber`. Loop; row from travel direction (vx sign). Keep the mine-drop logic.
6. pod.png -> `pod` while alive. Loop.
7. swarmer.png -> both `swarm` and `spawn`. Loop; row from travel direction.
8. baiter.png -> `baiter`. Loop; row from travel direction; run at 1.5x speed during its dash/charge.
Anything not listed (turrets, boss, hive, bullets, terrain) keeps its current art.

## Checks
- All 8 actor sprites appear in a live run (spawn one of each enemy type via __DR.EnemySys if needed, plus
  colonists and the player), each with the right row for its direction.
- Mid-run: switch to EXISTING VISUALS and back via the settings UI; meshes/sprites swap and G.score, G.wave,
  G.lives, enemy count and Player.x/y are identical before and after each switch.
- Fallback: temporarily point one sprite (e.g. lander) at a missing file in a test run; that type shows its old
  mesh, others still use sprites, zero page errors. Restore the real path afterwards.
