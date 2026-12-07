Turn SKYWARDEN (/workspace/index.html) into a true 2D pixel-art game when VISUALS = GENERATED SPRITES (the
default). The owner wants a flat retro 2D pixel look like early-80s side-scrolling arcade shooters: today it is a
3D perspective scene (nebula shader, ringed planet, 3D mountains, soft additive particle shader, bloom) with
pixel sprites pasted in, and even at minimum glow the shots look terrible.
Read the newest sections of /workspace/DEVELOPMENT_STATE.md first (sprite skin, TUNING, CamFrame, rx()/dxw()).

IMPORTANT - originality: make SKYWARDEN's OWN pixel style. Do not look at or reproduce anything from
/workspace/assets/defender-1981/ and do not copy any specific game's palette, terrain drawing or HUD layout.
Use only the SKYWARDEN sprites in /workspace/assets/skywarden/sprites/animations/ and the style rules below.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- EXISTING VISUALS must keep today's 3D look exactly (the toggle stays reversible mid-run, no state reset).
- Gameplay, collisions, TUNING, enemy AI, touch, audio unchanged. Keep rx()/dxw() for every x.
- Short headless checks; SwiftShader is slow, step the sim manually. Append a section to DEVELOPMENT_STATE.md.
  End with a summary: what renders how in pixel mode, files changed, checks + screenshot descriptions.

## P1 - Pixel renderer
- In pixel mode use an OrthographicCamera framing exactly the same world band CamFrame frames today (same follow,
  lead and phone framing), and render the scene into a low-resolution WebGLRenderTarget: internal height
  ART_H = 270 art pixels (width = round(ART_H * aspect)), NearestFilter, no MSAA; then blit it to the screen
  with nearest-neighbour upscaling (integer scale when it fits, otherwise nearest).
- Snap every sprite/quad position to whole art pixels (round in art-pixel space) so nothing shimmers.
- Bypass PostFX bloom and tonemapping entirely in pixel mode (CRT scanlines stay as the user setting).
- Turret, boss and hive keep their meshes; the low-res target pixelates them automatically.

## P2 - Pixel world (replace the 3D backdrop in pixel mode; hide nebula plane, planets, 3D ridges, asteroids,
   3D star layers)
- Sky: flat very dark indigo (#05061a) with two parallax layers of single-art-pixel stars (sparse, a few twinkle
  on a 2-frame blink), plus a far layer: a simple dithered pixel horizon band in deep violet.
- Ground: draw the gameplay surface from Terrain.height(x) as a 2D pixel silhouette: a 1-art-pixel ridge line in
  SKYWARDEN mint (#5cffc8) with a 1-pixel darker shadow line under it, the body filled with dark slate (#0e1a2b)
  using a 2-colour ordered (checker/Bayer) dither near the top that fades to solid below. Build it as a canvas
  texture per world tile (WORLD_W wide, 3 copies for wrap like D22) or regenerate it per frame for the visible
  span - whichever stays at 60 fps on a phone.
- Optional far mountains: one flat-colour pixel silhouette layer at ~0.3 parallax, darker than the ground.

## P3 - Pixel effects (pixel mode only)
- Player laser: a thin line 1 art pixel tall. Bright white 2-art-pixel head; behind it the beam colour (weapon
  colour) as solid segments that break into progressively shorter dashes with bigger gaps toward the tail, so it
  reads as a fast streak. No glow, no additive blob. It must start at the ship's nose (keep batch 12's fix).
- Enemy bullets: 2x2 art-pixel squares that blink between two colours every ~0.1 s.
- Explosions: 12-24 square shards (1-2 art pixels) flying radially in even directions with slight speed variance,
  colours stepping through a small palette (white -> yellow -> orange -> red), disappearing in steps (no alpha
  fade); larger enemies add a second ring of shards. Pod/swarm bursts keep their sprite animations.
- Thrust trail, sparks, pickups glints, hyperspace: same square-pixel particle rules.
- Implement as a separate instanced square-pixel particle system (or a pixel-mode branch in FX's shader with
  hard square points and no falloff), normal blending.

## P4 - HUD in pixel mode
- Use crisp pixel-style text: a monospace pixel font drawn without blur (e.g. a small bitmap font rendered with
  `image-rendering: pixelated`, or the existing font with text-shadow glow removed), HUD colours from the
  SKYWARDEN palette, no glow/text-shadow. Radar: 1-pixel dots on a flat dark panel with a 1-pixel border.

## Checks
- Screenshots at 1280x720 and 740x360 in pixel mode: describe sky, ground ridge, a laser in flight, an explosion,
  enemy bullets; confirm no blur/glow anywhere (sample pixels: every rendered pixel block is a multiple of the
  upscale factor).
- Toggle to EXISTING VISUALS and back mid-run: the old 3D look returns, state unchanged, zero errors.
- 60 fps budget: report draw calls / frame time in both modes; pixel mode should not be slower.
