SKYWARDEN (/workspace/index.html), EXISTING VISUALS (3D "modern" skin, `SET.visuals==='mesh'`) only.
Owner: the 3D player ship is too dark. Against the dark sky you only see its engine glow, not the hull.
Make it read as clearly as the sprite in GENERATED SPRITES mode, keeping the modern 3D look.

Keep this batch SMALL: your context window is limited. grep first, read only the sed -n ranges you need, keep
check output to a few numbers.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Pixel mode (GENERATED SPRITES, `Pix`, `PIX_ON`) must not change at all.
- Gameplay, sizes (`VisMatch`), framing (`GCam`), collisions, TUNING, audio: unchanged.
- The abduction cone (`mat.beam`) stays invisible. Keep audio muted in checks; step the sim manually
  (`G.state='playing'`, `__DR.step(1/60)`).
- Append a short section to /workspace/DEVELOPMENT_STATE.md and end with a short summary.

## Likely cause (verify)
`Assets` materials around `this.mat.hull` (~line 2577): hull 0x1a2431 metalness 0.86, hull2 0x2c3b4f metalness
0.72, trim 0x0a1016. The scene has no environment map, so very metallic, very dark materials reflect almost
nothing and render near black. Lights are at ~line 2495 (hemi, key, rim, amb).

## Do
- Player ship (`buildShip`): give it a readable light hull, like a lit fighter: light steel/silver-blue body
  (e.g. 0x8fa6c0 range), lower metalness (~0.3-0.45), a little emissive so it never goes black on the dark side,
  darker panels/trim only as accents. Keep cyan neon strips, canopy glow and engine glows.
- Add a thin bright outline/rim so the silhouette pops on the dark sky (e.g. an EdgesGeometry line set or a
  rim-light/fresnel term on the hull in mint/cyan). It must stay crisp at 740x360.
- Do not change shared materials in a way that makes other actors worse. If you change `mat.hull`/`hull2`/`trim`
  and they are shared, check what else uses them (grep) or give the ship its own materials.
- If enemy meshes (`mat.enemy`, `mat.enemy2`, `mat.chitin`) are just as unreadable, lift them the same way
  (lower metalness, a little emissive, keep their own hue) so they stay distinct from the player.
- Bloom (PostFX) must not blow the hull out to white.

## Checks (short)
- In EXISTING VISUALS at 1280x720, ship in mid-sky: average luminance of the hull pixels (exclude glow/neon)
  before and after; target: hull clearly lighter than the sky behind it (report both numbers).
- Screenshot description at 1280x720 and 740x360: hull shape and wings visible, outline visible, no white blowout.
- Toggle to GENERATED SPRITES and back mid-run: zero console errors, pixel mode unchanged.
