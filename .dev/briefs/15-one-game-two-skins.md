SKYWARDEN (/workspace/index.html) has two VISUALS settings. The owner says: GENERATED SPRITES (2D pixel mode,
`Pix`, `PIX_ON`) works well; EXISTING VISUALS ("modern" 3D look) has lots of bugs and the controls do not feel the
same. Goal: ONE game, two skins. Both modes must play identically (same camera, same framing, same on-screen ship
size and speed, same ground line, same hit sizes, same laser behaviour); only the art differs.

Keep this batch focused: your context window is limited. grep first, read only sed -n ranges you need, keep check
output to a few numbers.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- GENERATED SPRITES / pixel mode is the reference: do not change how it looks or plays.
- Gameplay code (Player, EnemySys, collisions, TUNING, touch, audio) stays shared and unchanged.
- The abduction cone (`mat.beam`) is intentionally invisible in both modes (owner request). Keep it that way.
- Step the sim manually for checks (`G.state='playing'`, `__DR.step(1/60)`); keep any audio muted.
- Append a short section to /workspace/DEVELOPMENT_STATE.md and end with a summary.

## Observed in EXISTING VISUALS (host, 1280x720 and 800x630)
1. Ship mesh is tiny compared with pixel mode, so the ship reads differently and feels harder to steer.
2. The tall 3D ridges (terrainGroup children) are a big jagged backdrop that does not match `Terrain.height()`:
   colonists stand on an invisible line below/inside it and the player cannot see the real ground.
3. On player death a cyan shockwave ring/flash (FX.ring / FX.flashes) grows to fill most of the screen with a
   solid cyan arc, plus a large cyan shape at the bottom of the screen. Pixel mode clears these.
4. The perspective camera adds parallax/scale differences between the ship, enemies and bullets, so the same
   inputs look different on screen than in pixel mode.

## Do
- Gameplay layer camera: in EXISTING VISUALS render the gameplay `scene` with the SAME orthographic framing the
  pixel mode uses (`Pix.cam` math / CamFrame), at full screen resolution (no low-res target, no pixel snap). Keep
  the modern backdrop (nebula `bgScene`, planets, star layers, far ridges) drawn behind it with its own camera so
  it still has depth/parallax, then PostFX bloom as today. Result: ship, enemies, bullets and ground sit at the
  exact same screen positions and sizes in both modes for the same game state.
- Actor sizes: scale each 3D mesh so its on-screen size matches the sprite of the same actor in pixel mode
  (measure the sprite quad size; ship, lander, mutant, baiter, bomber, pod, swarmer, humanoid, mines, pickups).
- Ground: draw the gameplay surface from `Terrain.height(x)` in modern style (glowing mint ridge line with a soft
  dark fill below, smooth not pixelated) as the front ground layer, exactly where the pixel-mode ridge is. The
  big 3D ridges may stay only as a far, dim parallax backdrop that never rises above the gameplay ridge on screen.
- FX: cap ring and flash sizes in screen terms (a death ring at most ~1/4 of the screen height, fading out,
  never a solid fill); remove the large bottom shape (find what it is first: log the object name/type).
- Laser and enemy bullets: same start point (nose), same length and timing as pixel mode; modern glow styling.
- Toggling mid-run keeps working both ways with no state change and no errors.

## Checks (short)
- For the same game state, print screen x/y of the ship, 3 enemies, 1 colonist and the ground ridge at 3 x
  positions in both modes: differences <= 3 px at 1280x720 and 740x360.
- Ship on-screen width in both modes (within 15%).
- Death in EXISTING VISUALS: screenshot description, no screen-filling ring.
- Zero console errors; pixel mode screenshots unchanged.
