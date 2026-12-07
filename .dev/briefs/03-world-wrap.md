Fix one bug in /workspace/index.html (SKYWARDEN, single-file Three.js game). Found by playing in a real
desktop browser. Read /workspace/DEVELOPMENT_STATE.md first.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Targeted edits only. One short headless check at the end; no soak tests.
- Append the fix to the bug table in DEVELOPMENT_STATE.md (next D-number) and end with a short summary
  naming every function you changed.

## B7 - Ship, ground and enemies vanish near the world seam (world wrap) - CRITICAL
The world wraps at WORLD_W=7200, but positions and rendering disagree about the seam:
- `Player.x` is never wrapped (observed 7051, 7252, 7312: values >= WORLD_W).
- `G.camX` follows with `G.camX += wrapD(targetX-G.camX)*...`, so it takes the short way round and goes
  negative (observed camX=-148 while Player.x=7051).
- `respawn()` / game start set `Player.x = wrapX(G.camX)`: with camX=-148 that is 7052, so the ship is
  placed 7200 units away from the camera. Observed at a fresh CADET start: camera.position.x=-148,
  ship mesh at x=7051 -> ship and ground completely off-screen, empty sky shown.
- Enemies and colonists live in [0,WORLD_W) and their meshes are placed at their raw x
  (observed enemy e.x=6707 with mesh.position.x=6707 while the camera is near 0), so anything on the
  other side of the seam is drawn 7200 units away and is invisible.

Fix at the root, in one shared place:
1. Keep simulation x in [0,WORLD_W): wrap Player.x after movement (and anywhere else x is integrated:
   bullets, enemy bullets, mines, pickups, FX if they use world x), and keep G.camX wrapped too.
2. Render every world object at `G.camX + dxw(G.camX, obj.x)` (its nearest image to the camera) instead
   of its raw x. Find where meshes get `position.x`/`position.set(` from sim x (player, enemies,
   colonists, bullets, mines, pickups, boss, FX particles/rings) and route them through ONE helper,
   e.g. `function rx(x){ return G.camX + dxw(G.camX, x); }`.
3. Check terrain/background layers that use `wrapBase` still line up after camX is wrapped, and that
   collision code uses dxw (not raw subtraction).

Acceptance (check with __DR in the page): fly right across x=7200 and left across x=0 several times:
camera.position.x and Player.mesh.position.x stay within ~300 units of each other, Player.x stays in
[0,7200), and an enemy placed at x=100 is drawn ~within the screen when the player is at x=7150.
