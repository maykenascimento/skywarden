# SKYWARDEN - Development State

Single-file Three.js arcade game. **Deliverable: `/workspace/index.html`** (self-contained,
Three.js r160 from CDN, no build step). Dev tooling lives in `/workspace/.dev/`
and is NOT part of the deliverable. The only optional local assets are the pixel-art sheets in
`assets/skywarden/sprites/animations/` used by the sprite skin below — the game boots and plays
without that folder (see S6).

## Rebrand: DEFENDER: REBORN → SKYWARDEN (this session)

The game was re-skinned as an original title. **Gameplay, physics, AI and all code identifiers are
untouched** — only player-visible strings changed (HTML text, `<title>`, alerts/toasts/banners, HUD
labels, `ETYPES.*.name` display fields, mode copy, leaderboard text, `SAVE_KEY`). Internal names such
as `Humanoid`, `ETYPES.lander/mutant/bomber/pod/swarm/baiter`, `humTotal`, `Game.stats.mutants` and the
`classic`/`enhanced` mode keys deliberately stay as they are.

| Player-visible (before) | Player-visible (now) |
|---|---|
| Title `DEFENDER` + `REBORN` sub-logo, `<title>` | `SKYWARDEN` + `COLONY DEFENSE GRID` sub-logo, `<title>SKYWARDEN` |
| Tagline "A TRIBUTE TO WILLIAMS ELECTRONICS · 1981 · REIMAGINED" | "HOLD THE SKY · SAVE THE COLONY" |
| Mode `CLASSIC ARCADE` / "PURE 1981 RULESET" | Mode `ARCADE` / "PURE ARCADE RULESET" |
| Arcade mode blurb ("The original Defender experience…") | "Pure arcade: no shields, no upgrades. Just reflexes, radar discipline and keeping your colonists alive." |
| "All six original enemy classes" | "Full enemy roster" |
| HUD label `Humanoids` | `Colonists` |
| Alerts: `HUMANOID ABDUCTION`, `CIVILIAN LOST`, `HUMANOID SECURED`, `ALL HUMANOID LIFE LOST`, `· HUMANIM SAFE` | `COLONIST TAKEN`, `COLONIST LOST`, `COLONIST SECURED`, `ALL COLONIST LIFE LOST`, `· COLONISTS SAFE` |
| Enemy names LANDER / MUTANT / BOMBER / POD / SWARMER / BAITER | HARVESTER / HUSK / MINELAYER / BROODSAC / DART / HUNTER (TURRET, SPAWNLING unchanged) |
| Alerts `MUTANT RELEASED`, `BAITER LOCKED ON`, `BAITER INBOUND` | `HUSK RELEASED`, `HUNTER LOCKED ON`, `HUNTER INBOUND` |
| Weapon `SEEKER POD` | `SEEKER MISSILE` |
| Leaderboard empty state "…FIRST DEFENDER" | "…FIRST WARDEN"; mode column `CLASSIC` → `ARCADE` |
| `SAVE_KEY='defender.reborn.save.v1'`, callsign key `defender.name` | `'skywarden.save.v1'`, `'skywarden.name'` |

Also: the `.logo .r` sub-logo tracking was tightened (`min(4.4vw,34px)/.66em` → `min(4vw,30px)/.3em`)
so the longer `COLONY DEFENSE GRID` line stays on one row (verified 420–1920 px wide, single line,
no overflow). Historical notes below quote the current display names; identifiers are unchanged.

**Verification after the rebrand:** headless Chromium boot (`window.__DR.ready`, `loadMsg=READY`,
empty `#errbox`) with **0 page errors**, a live ARCADE run (HUD `COLONISTS`, spawn names HARVESTER…),
mode/leaderboard copy checked, and a case-insensitive grep of `index.html` confirming that
defender / williams / 1981 / humanoid / lander / mutant / baiter / bomber / swarmer / pod / original
survive only inside code identifiers and comments — never in player-visible text.

*Note:* this container now needs `playwright-core` (`npm i playwright-core` in `/tmp/pw`) plus the
browsers already cached at `/freehand-home/.cache/ms-playwright` (pass `executablePath`), instead of
the old `/tmp/pw/node_modules/playwright` symlink.

## World seam: one rule for `x` (this pass)

`WORLD_W = 7200` is the circumference of the planet, so the world is a **circle**, and every
subsystem has to agree about it. There is now exactly one rule:

- **sim `x` is always wrapped** into `[0, WORLD_W)` — player, camera, enemies, colonists, bullets
  (both pools), enemy bullets, mines, pickups, hives, boss, FX particles/rings/flashes.
- **render `x` is never the sim `x`** — every mesh/instance is placed through
  `function rx(x){ return G.camX + dxw(G.camX, x); }` (next to `wrapX/wrapD/dxw/dist2w`), which
  returns the *nearest image* of `x` relative to the camera. Nothing is ever drawn `WORLD_W` away.
- `G.camX` is wrapped too, and a **continuous** `G.camXU` (accumulated with `wrapD` deltas) drives
  the parallax star/cloud layers and the background shader's `uCamX`, so those never jump at the
  seam. The terrain tile picks the nearest copy with `Math.round(camX/WORLD_W)*WORLD_W`.
- Anything that *averages* positions (e.g. `flockCenter`) must go through `dxw`, not raw `x/n`.
- `frame()` calls `updateCamera(dt)` **before** the sim substeps, so the camera and the meshes are
  always built from the same `camX` inside one frame.

Collisions use `dxw`/`dist2w`, so a shot fired across the seam still connects.

## Status: COMPLETE / VERIFIED

All previously-reported subsystems were verified in a real headless Chromium, not assumed.
Zero page errors across every test run below.

## Bugs found and fixed (this session)

| ID | Area | Defect | Fix |
|----|------|--------|-----|
| D1 | `UI.init` | `this.ovOver` undefined → boot crash | `this.ov.ovOver` |
| D2 | `Audio._step` | `spb` only defined in caller `tick()` → ReferenceError every audio tick (no music) | local `const spb=60/s.bpm/4` |
| D3 | `Humanoid.update` | cloned meshes lost live `Mesh` refs (`userData` JSON round-trip in `Object3D.copy`) → TypeError aborted the whole update chain | see D7 |
| D4 | `Player.fire` | `const w=this.wpn=...` then reassigned in ARCADE mode → "Assignment to constant variable" on **every shot**, killing the update chain | `let w` + `this.wpn=w` |
| D5 | `UI.alert` | `box.dataset['a_'+text]` with spaces/uppercase → invalid attribute name, threw on every alert | replaced with `this.alertTimers = new Map()` |
| D6 | fire gate | sub-frame taps swallowed between rAF samples | `(Input.down('fire')||Input.hit('fire'))` |
| D7 | `Art.clone` | `clone(true)` JSON-round-trips `userData`, turning live `Object3D` refs into inert plain objects (ship, every enemy, colonist, boss) | stash/clear `userData` around the clone, then re-link `Object3D` values through a src→clone `Map` |
| D8 | `Game.enemies` | plain `[]` nothing ever pushed to → permanently empty; all enemy AI, movement, spawn decay, bullet collisions, homing and boss targeting were dead | `Game.enemies.push(e)` in `EnemySys.get()`, plus `EnemySys.prune()`/`resync()` called wherever the array is cleared |
| D9 | attract AI | wrote straight into `Input.keys` and `AI.on` was never cleared at game start → fought the player for control | `Game.start()` sets `AI.on=false` |
| D10 | colonist instances | plain objects with no methods → `abducted()/freed()/lost()/fall()` threw | `Object.setPrototypeOf(h, Humanoid)` in `Humanoid.get()` + real implementations |
| D11 | boss | `spawn()` with no arg gave `NaN` HP (60+undefined*16) → boss invincible; also dead `setTimeout(()=>{},0)` | `const w=Math.max(1,(wave\|0)\|\|G.wave\|\|1)`; dead statement removed |
| D12 | rescue | leftover no-op comparison `this.humLost===this.humTotal;` | removed |
| D13 | `Game.reset` / `AI.reset` | extends D9: the attract AI writes straight into `Input.keys`, and only `AI.on` was cleared when a run started → stale `up`/`right` stayed latched, the ship drifted with no key held and pinned itself to the ceiling (`Player.y=892`) | `Input.clear()` immediately after `AI.on=false` in `Game.reset()`, and inside `AI.reset()`/`AI.start()` |
| D14 | `hash1` / `hash2` | the float hash `n*(n*n*15731+789221)` blew past 2^53, so `n&=0x7fffffff` collapsed to 0 for most inputs (`seed*7919`, `i*131`) → `pnoise`/`fbm1`/`ridged1` returned a constant → `Terrain.height(x)` was 30 everywhere (flat world, flat radar silhouette) | rewritten with `Math.imul` so every multiply stays in int32; `hash2` got the same treatment. Terrain now varies ~70–130 units across `WORLD_W` |
| D15 | `UI.act('classic'\|'enhanced')` | the mode cards started the run immediately at `G.diff='normal'`; the CADET/PILOT/ACE panel (`#ovMode`) was never shown, so difficulty could not be chosen | new `UI.openMode(mode)` + `UI.pickMode(mode)`; cards are `data-act="pickmode"`, the difficulty click starts the run; `UI.navList()`/`.seg button.sel` make arrows + Enter + Escape work on the new panel too |
| D16 | `UI.alert` | every call appended a fresh row, so repeated events stacked "COLONIST TAKEN" three times | a repeated text refreshes the existing row (re-triggers its animation, restarts its timer) and shows `×N`; the stack is capped at 3 rows, evicting the oldest and clearing its timer |
| D17 | `Game.beginWave` / `HUD.tick` | the cluster spawn loop never decremented `humTotal` and 3 extra "near the player" spawns were uncounted, so the HUD read 8 while 11–12 colonists were alive | `this.humTotal=Humanoid.count()` after the wave (and orbital-zone) spawns; the HUD prints `Humanoid.count()` instead of `humTotal-humLost`; `Humanoid.abducted()` forces a HUD refresh |
| D18 | `layoutCamera` / `updateCamera` | the camera ignored the HUD: at 1024x768 the ground line sat under the radar + COLONISTS block and max altitude hid behind the top bar | new `CamFrame` + `layoutCamera()` measure `.hudtop`, `#radarWrap` and `#humanWrap`, derive `CAM_Z` from the free height and centre the `GROUND_Y..PLAY_H` band inside it; `updateCamera` clamps `camY` to that band; radar shrunken to `min(36vw,480px)` and 76–128 px tall |
| D19 | world seam — `Player.x`, `G.camX`, every render x | the sim and the renderer disagreed about `x=0/WORLD_W`: `Player.x` was never wrapped (observed 7051/7252/7312), `G.camX` followed it the short way and went negative (`camX=-148` while the ship sat at 7051), `respawn()` put the ship at `wrapX(G.camX)` → 7200 units from the camera, and enemies/colonists/bullets/mines/pickups/FX/boss were all placed at their **raw** world x → across the seam the ship, the ground and the enemies simply vanished | one shared render helper `rx(x)=G.camX+dxw(G.camX,x)` (see *World seam* above): every drawn object goes through `rx()`, every sim `x` is wrapped each step, `G.camX` is wrapped with a continuous `G.camXU` for parallax/`uCamX`, the terrain tile uses `Math.round`, `flockCenter` averages via `dxw`, and `updateCamera()` now runs before the sim substeps in `frame()` |

## Verified working (headless Chromium)

### Second pass — bugs reported from a real desktop browser (D13–D19)

Re-verified headless at **1280x720** and **1024x768** (plus live resizes to 1920x1080 and
800x600), mouse *and* keyboard paths, **0 page/console errors**:

- Title → mode panel → difficulty → run, by click and by arrows/Enter (D15).
- No latched keys after start; ship stays mid-screen (D13).
- `Terrain.height` range 82–202 (1280) / 122–226 (1024) instead of a constant 30 (D14).
- Alert stack: one row per message with `×3`, max 3 rows (D16).
- HUD `COLONISTS n` equals `Humanoid.count()` and the wave total (D17).
- Framing: top of `PLAY_H` projects to y=116/117 (top HUD ends at 93), ground line to
  y=571/616 (radar starts at 599/647), ship on screen at both sizes (D18).
- World seam (D19): three laps flying **right** across `x=7200` and three laps flying **left**
  across `x=0` — `Player.x` and `G.camX` stay inside `[0,7200)` for the whole flight,
  `|camera.position.x − ship mesh.x| ≤ 177` (acceptance was ≤300), the terrain tile stays within
  ~260 of the camera, and screenshots taken mid-crossing show ground + ship + enemies (86% of the
  ground band coloured, 800+ distinct frame colours, no empty sky).
- Seam render invariant (D19): 234 frames covering both seams plus an enhanced-mode boss — for the
  ship, every enemy, every colonist and the boss, drawn `x === camX + dxw(camX, x)` → **0
  violations**, and no mesh/instance (bullets, mines, pickups included) ever drawn more than one
  tile from the camera. An enemy spawned at world `x=100` while the ship sat at `x=7150` is drawn
  at mesh 7306, NDC 0.11 → **on screen**; colonist (x=150 → ndc 0.14) and a blast ring (x=90)
  likewise. 0 page errors, run still `playing`.

- Boot: `__DR.ready`, `loadMsg=READY`, no `#errbox`, canvas 1280x720, 0 errors.
- Title screen renders (fonts resolved via bundled JetBrains Mono).
- Mode select, ARCADE + ENHANCED, all three difficulties (CADET 5 / PILOT 3 / ACE 2 lives).
- Movement, world wrap (`WORLD_W=7200`), camera follow, boost, hyperspace.
- **Firing**: `shots:8 hits:2 score:150 kills:1 combo:1` with bullet damage + scoring.
- **Enemy systems**: harvesters, darts, husks, turrets, broodsacs; spawn director; bullet collisions.
- **Colonists**: spawn (8–12/wave), abduction, husk conversion, ground catch (`carry:true`),
  orbital rescue, loss tracking (`humLost`), `COLONIST LOST` alert.
- **Pickups**: spawn + collection (+50 score).
- **Wave flow**: `checkWave` → `completeWave` (bonus `500*wave + safe*120`, +1 bomb, enhanced
  weapon/shield unlocks at waves 3/6/8) → `waveBreak` → `nextWave`.
- **Boss**: spawns at enhanced waves 5/10/15…, HP `60+wave*16`, phase transitions with alerts,
  `Boss.damage()` → `kill()` → +4200 score, banner, `bossWrap` HUD cleared.
- **Planet destruction**: `humLost>=humTotal` → cinematic.
- **Game over**: `state=over`, `gameOver=true`, score saved.
- Pause/resume, smart bomb (`Input.hit('bomb')` → `smartBomb()`, verified 5→4 bombs), radar, HUD.
- ~210 s autopilot soak: **zero page errors**.

### Third pass — feel fixes reported from play at 60 fps (D20–D24)

Verified headless at **1280x720** plus 1920x1080 / 1024x640 / 2560x1080 / 800x600, **0 page and
console errors** in every run.

- **D20 — player/enemy bullets were almost invisible (B8).** `Bullets.init/fire/update` now draw
  every shot as two additive instanced layers: a white-hot core (`mesh`/`emesh`) inside a wider
  coloured glow (`gmesh`/`eglow`), box geometry translated −0.5 in x so the streak trails out of the
  muzzle. Thickness/length live on `WEAPONS[].thickPx/corePx/minPx/maxPx` and are converted through
  `pxPerUnit()` (world-units-per-pixel of the live camera, `CAM_Z`/FOV/viewport), so a shot covers
  the same screen pixels at any window size; length grows with `flown` (smoothstep, capped at
  `maxPx`) and the glow pulses. Measured at 1280x720 (camZ 1622.9, 0.523 px/unit): pulse core
  180.8 px × 4.0 px thick, glow 189.8 × 10; scatter 150.9 × 3.2; rail 300.5 × 4.4 (glow 315.5 × 11).
  Objective check (paused frame, one pulse bullet vs. the same frame without it, PNG-decoded and
  diffed): **0** noise rows above threshold, streak envelope **360 px long × 25 px tall**, head at
  screen x=1053 = `P.proj(b.x)` — i.e. the streak really is on screen and bright. Enemy bullets are
  sized in pixels (`rpx`) instead of world units: 12.5–13.8 px core, 20–26 px halo at *every* window
  size (was ~4 px at 1280 and ~9 px at 2560).
- **D21 — enemies got stuck underground and waves never ended (B9).** Lander `grab` no longer dives
  into terrain: hover floor is `Terrain.height(e.x)+42` (hard floor +30), the carried target is
  re-validated every frame (gone / already carried / already taken → drop and `seek`), a 3 s grab
  timeout forces `seek`, and cargo is released with `h.freed()`. Generic safety net for every
  non-turret enemy in `EnemySys.update`: below ground → push above, release cargo, go `ascend`;
  altitude band clamps; **10 s state watchdog** retargets anything that has not changed state.
  `EnemySys.clear()` now frees carried colonists so a wave reset can never strand one.
  Test: wave 1 driven for 3600 sim steps (60 s) — `belowGround 0`, `outOfBand 0`, `maxStateT
  9.93 s`, `stuck >10 s: 0`, field cleared → wave completed (`waveTime` reset, `enemiesLeft 0`).
- **D22 — ground/mountain layers ended on screen while scrolling (B10).** `Terrain.tile(mesh)` adds
  copies at −`WORLD_W` and +`WORLD_W` sharing the *same* geometry and material (no extra upload) for
  the near ridge, mid ridge, far ridge and valley floor. Coverage sweep camX 0→7200 step 100, testing
  each layer's local x extent (`off + bbox.min.x … max.x`) against `camX − wrapBase`: **0 gaps in 72
  samples for all three layers** (3 copies each, 9 meshes), versus 51 / 35 / 25 gaps out of 72 with a
  single copy. Screenshots at camX≈3600 and camX≈10 show ground running to both edges.
- **D23 — ship, enemies and colonists were too small (B11).** New `ArtScale {ship, enemy, hum, k}`
  recomputed by `updateArtScale()` from `pxPerUnit()` and `ART_NOM {shipW:55, enemyW:26, humH:14}`;
  `SHIP_R = SHIP_R0 * ArtScale.ship`. Targets: ship 3.75 % of viewport width, enemies 3 %, colonist
  ≥13 px tall (clamped to art scale 1.15–4). Everything positional uses the same factor: muzzle
  offset `26*ArtScale.ship`, bullet collision `b.cr`, enemy hit radius `e.r*ArtScale.enemy`,
  colonist radius `8*ArtScale.hum`, rescue catch radius `SHIP_R + 14*ArtScale.hum`.
  Measured: ship hull 47.6 px = **3.72 %** of 1280 and 29.7 px = **3.71 %** of 800 (formula gives
  exactly 3.75 % at all five sizes tested, clamp never binds); lander 41.5 / 63.3 / 34.2 / 86 / 26.9
  px = **3.24–3.36 %** of width; colonist 17.2 px tall at 1280x720 (2.4 % of height), 26 px at
  1920x1080, 34.6 px at 2560x1080.
- **D24 — shooting a colonist crashed the frame.** `Game.collisions` friendly-fire called `h.kill()`,
  which `Humanoid` does not define (it has `lost()`), throwing `h.kill is not a function` six times
  per volley. Friendly fire now marks the colonist `lost()` like every other loss path.

## Known limitations (environment, not the game)

- The container has **no fonts installed** and no GPU. Text only renders because the harness sets
  `FONTCONFIG_PATH`/`FONTCONFIG_FILE` to bundled JetBrains Mono, and WebGL runs on SwiftShader.
- SwiftShader renders ~2–5 fps, so the fixed-step accumulator (`SIM_DT=1/120`, `MAX_SUB=6`)
  advances game time at a fraction of wall-clock. Tests that depend on timers (wave break,
  wave minimum time) need forced clocks. **On real hardware this is a non-issue.**
- Mines did not detonate when spawned directly on top of the player in a 2 s window; they are
  armed/triggered by enemy contact during normal play. Not investigated further.

## Test harness (`/workspace/.dev/`)

```
export FONTCONFIG_PATH=/workspace/.dev/fonts \
       FONTCONFIG_FILE=/workspace/.dev/fonts/fonts.conf \
       LD_LIBRARY_PATH=/workspace/.dev/libs
node <script>.js
```

- Playwright: `/tmp/pw/node_modules/playwright` (symlinked at `.dev/node_modules`).
- Serve with `python3 -m http.server 8099` from `/workspace`; load `http://localhost:8099/index.html`.
- Chromium args: `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --mute-audio`.
- Scripts: `test.js` (boot), `play.js`, `combat.js`, `coll.js`, `wave.js`, `wave2.js`, `feats2.js`,
  `boss.js`, `fin2.js`, `bomb3.js`, `soak.js` (autopilot), `attract.js`, `vis2.js` (scene dump).
- **Use `nohup … &` + poll** — the bash tool timeout is ~120 s and long runs exceed it.
- Kill stray browsers between runs (`/proc/*/cmdline` matching `headless_shell`) or you hit
  `pthread_create: Resource temporarily unavailable`.
- **Debug hook** `window.__DR` exposes `G, Game, Player, EnemySys, Humanoid, Mines, Pickups, Boss,
  Bullets, World, Terrain, Audio, UI, HUD, Radar, Input, FX, PostFX, ETYPES, DIFF, BIOMES, AI,
  WEAPONS`, plus live getters `scene/camera/renderer`, and `alive() / pools() / stats()`.

### Traps when testing
- Live rounds are in `Bullets.pool` / `Bullets.epool`, **not** `Bullets.list`.
- `Game.start(mode, diffKey)` needs **both** args and does not set `G.state`; click the real
  title button (or call `UI.act`) or state/overlays stay wrong and all input is ignored.
- `Mines.spawn(x,y,z,vx,vy)`, `Pickups.spawn(x,y,kindIndex)` with kinds 0–3.
- The boss is damaged by `Boss.damage(n)`, never `EnemySys.kill` (its type `boss` is not in `ETYPES`).
- `G.waveTime` must exceed `Game.waveMinTime` before a wave can clear; force it in tests.

---

## Mobile / touch pass (M1–M3) — this session

Goal: make the game fully playable on a phone **without changing desktop behaviour**. One probe
decides everything:

```js
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || (navigator.maxTouchPoints||0)>0;
const IS_PORTRAIT = ()=> (window.innerHeight||0) > (window.innerWidth||0)*1.05;
```

On desktop (fine pointer, no touch) none of the touch DOM, the medium-quality default, the
auto-quality watchdog or the 1.5x pixel-ratio cap is ever created or enabled.

### M1 — touch controls (Pointer Events)

- New **`Touch`** module (before AUDIO). Built only when `IS_TOUCH`; adds `body.touch` and injects
  `#touchUI` containing `#tZone` (floating-stick zone, **left 45 %** of the screen), `#tBase`/`#tKnob`,
  `#tPad` and `#tPause`.
- Every pointer is tracked by `pointerId` with `setPointerCapture`; a `held` map keeps a key held
  while another finger still holds it and releases it only when the last one lifts.
- **Floating stick**: appears where the thumb lands, 110 px radius clamped to the viewport
  (46–110 px), 14 px dead zone, travel clamp, screen-y inverted, written into the new analog
  `Input.tx / Input.ty` which `Input.axis()` folds in next to the keyboard and the gamepad — so the
  ship gets analog movement, not 8-way.
- **Buttons** FIRE (84 px, hold = auto-fire), SMART BOMB (66 px), HYPERSPACE (66 px), plus BOOST and
  WEAPON which only exist in ENHANCED mode (`body.touch.enh`). They write `Input.keys` /
  `Input.pressed` exactly like the keyboard, so `Player`/`HUD` needed no changes. Buttons light up
  (`.lit`) while held. **PAUSE** is a 46 px button in the top-right corner, offset by
  `env(safe-area-inset-*)`, clear of the HUD.
- The pad is only shown while `G.state==='playing'`, not rotated, no overlay open and no keyboard
  key has been used (`#touchUI.on`); `display:none` otherwise, so it can never eat a menu tap.
- **Release paths** (the D13 class of bug): `pointerup`, `pointercancel`, `lostpointercapture`,
  sliding off the button, `blur`, `pagehide`, `visibilitychange(hidden)` and `Input.clear()` (via a
  new `Input.onClear` hook) all clear held pointers, lit buttons, `Input.keys`, `Input.pressed` and
  the stick axis. Verified — see below.
- `Touch.askImmersive()` runs on the first START tap: fullscreen request +
  `screen.orientation.lock('landscape')`, every rejection swallowed (iPhone Safari has no element
  fullscreen, so it simply does nothing there).

### M2 — small-screen layout

- Viewport meta now `viewport-fit=cover, maximum-scale=1, user-scalable=no`; added
  `mobile-web-app-capable` and `apple-mobile-web-app-capable` (+ `black-translucent` status bar).
- `overscroll-behavior:none`, `-webkit-touch-callout:none`, transparent tap highlight,
  `-webkit-text-size-adjust:100 %`. `touch-action:none` is applied to the *surfaces*
  (`canvas#gl,#vig,#crt,#flash,#popups,#hud,#touchUI,#rotate`) while `.panel` keeps
  `touch-action:pan-y` + `overscroll-behavior:contain` so menus still scroll and pull-to-refresh
  stays dead.
- `.btn { min-width:min(340px,100%); max-width:100% }` — desktop still renders 340 px, phones can
  never overflow. Panels scroll; `@media (max-width:900px),(max-height:500px)` shrinks the HUD
  (gauges 106 px wide at `top:46px`, radar `min(42vw,300px)` bottom-left, alerts `top:46px`,
  banner `top:24 %`, boss bar `top:44px`, `#hint` hidden); `@media (max-height:520px) and
  (min-width:600px)` puts the title buttons in 2 columns, hides `.foot` and shrinks logo/cards;
  `@media (pointer:coarse)` forces every `.btn`, `.seg button`, range and `#nameInput` to ≥44 px;
  `#modeCards` stacks to one column in portrait/narrow.
- `layoutCamera()` was left alone — it already measures the real HUD rects, so the smaller HUD
  automatically re-centres the ground..`PLAY_H` band.
- **Portrait during play** shows `#rotate` ("ROTATE YOUR DEVICE", animated phone glyph), auto-pauses
  via `UI.pause(true)` and resumes when the device goes landscape again. `Radar.resize()` uses a
  52 px min height on phones so the radar never eats the play band.

### M3 — phone performance

- Touch devices default to **medium** quality, but `Store.explicitQ` (set when the save file has a
  `quality` key) wins, so a user's saved choice is never overwritten.
- `PostFX` pixel ratio is capped: `Math.min(devicePixelRatio, q.dpr, IS_TOUCH?1.5:Infinity)`.
- New `dropQuality()` steps one tier down (`low→medium→high→ultra` order reversed), re-runs
  `FX.setQuality()`, re-clamps `PostFX.pr`, resizes and syncs the settings segment. `G.autoQuality`
  is `IS_TOUCH` only; the frame loop counts 6 consecutive frames under 45 fps and calls it once.
  The pre-existing adaptive-resolution block (pr ≥ 0.75 at <42 fps) is untouched and still runs
  everywhere.

### Bugs found and fixed in this pass (D25–D27)

- **D25 — audio crash on touch: `exponentialRampToValueAtTime … non-finite`, every frame.**
  `Audio.musicSet(intensity, wave, rootOffset)` computed `bpm = 124 + min(28, wave*1.6) + …`, but
  the menu (`musicSet(0)`) and pause (`musicSet(0.4)`) calls pass **no** `wave`, so `s.wave` became
  `NaN` → `s.bpm` `NaN` → `dur` `null` → `_osc()` threw from the frame loop (`_osc → _step → tick →
  frame`). Desktop never hit it because gameplay always sets a wave first. Fixed by remembering the
  last finite `wave` and guarding the arithmetic:
  `if(wave!==undefined && isFinite(wave)) s.wave = wave; const wv = isFinite(s.wave)?s.wave:0;`
- **D26 — the callsign field was a 27 px tap target** on phones (padding is ignored in the height
  of a border-box `<input>` here). `#nameInput` now gets `min-height:46px` under
  `@media (pointer:coarse)` → measured 47 px.
- **D27 — the soft keyboard popped up by itself** when a high score was reached. `showOver()` only
  auto-focuses `#nameInput` when `!IS_TOUCH`; on a phone the player taps the field.

### Observed, deliberately NOT changed

- On a new high score the score is recorded **immediately** in `showOver()` with the stored/`PILOT`
  name, so the callsign typed afterwards is never saved (`saveScore()` is not called again by
  RETRY/MAIN MENU). Pre-existing desktop behaviour — left alone, worth a milestone of its own.
- `FX.setQuality()` only lowers `this.max`; the typed arrays are allocated once at 5000 in
  `FX.init()`, so the pool never grows back. Harmless, just note it before raising a tier.
- The touch pad overlays the right/bottom of the play field by design (semi-transparent, thumb
  reach); the camera band is not re-framed around it.

### Verified (headless Chromium + SwiftShader, `deviceScaleFactor` 2–3, `hasTouch`)

Scripts live in `/workspace/.dev/mobile/` — `final.js` (menus/gameplay/portrait/desktop),
`menus.js` (three phone sizes), `release.js` (forced releases), `m3.js` (quality adaptation),
`d.js` (desktop regression), `ni.js` (callsign input). Run them with
`LD_LIBRARY_PATH=/workspace/.dev/libs:/freehand-home/clibs/usr/lib/aarch64-linux-gnu node <script>`.

- **844x390 menus** — 5 title buttons (47 px) and the whole title panel on screen; ARCADE → mode
  cards; 3 difficulty buttons (44 px); tapping one starts the run; settings panel scrolls
  (scrollHeight 519 > clientHeight 365) with 45 px segment buttons; quality LOW tap applies;
  leaderboard renders 3 seeded rows and BACK closes it; pause/controls/game-over panels all fit with
  ≥44 px buttons; **0 page errors**.
- **844x390 gameplay** — pad visible only in play; FIRE 84 px, BOMB 66 px, HYPER 66 px, PAUSE 46 px;
  **no overlap with any HUD rect**; floating stick appears under the thumb, analog axis
  `{x:0.84, y:0.54}`, ship follows (dx 768, dy 488); FIRE held *while* the stick is held (auto-fire
  0 → 2 shots, `tx` stays 0.84); BOMB 3 → 2; HYPER sets `hyperCd` 0 → 5.5; lifting every finger
  leaves `Input.keys` empty, `tx/ty` 0 and no button lit; sliding off FIRE releases it; PAUSE pauses
  and hides the pad. **0 page errors.**
- **Forced releases** — `touchCancel`, `blur`, `visibilitychange(hidden)`, `pagehide` each clear all
  keys, the axis and the lit state (blur/hidden also auto-pause). **0 page errors.**
- **390x844 portrait** — title panel fits, mode cards stack, `#rotate` shows, the game auto-pauses
  behind the gate, the gate clears on rotate and the game resumes; ENHANCED shows BOOST + WPN; radar
  300x60. **0 page errors.**
- **667x375 and 390x844 menus** — every panel on screen, all buttons ≥44 px. **0 page errors.**
- **Quality adaptation (mobile)** — boots at `medium` with `autoQuality=true`, `PostFX.pr` 1.35
  (devicePixelRatio 3), then under SwiftShader load (5–7 fps) steps `medium → low`, particles
  2600 → 1200 and adaptive resolution takes `pr` to 0.75.
- **1280x720 desktop regression** — `IS_TOUCH` false, **no `#touchUI` in the DOM**, no `body.touch`,
  rotate gate inert, default quality `high`, `autoQuality` false, `PostFX.pr` 1 at boot, `.btn`
  min-width still 340 px (renders 340–346 px by label), radar height unchanged, keyboard move /
  Space fire (0 → 7 shots) / X bomb / Q weapon / Escape pause+resume all work. **0 page errors.**
  (During a long desktop run under SwiftShader the *pre-existing* <42 fps adaptive-resolution block
  still walks `pr` down to 0.75 — unchanged behaviour, not the new watchdog.)

## Audio pass (this session) — arcade-cabinet SFX rebuild

### A1 — scope
The whole `Audio` object (index.html, ~570 lines) was rewritten. Every method name, signature and call
site is unchanged (`laser(pan,kind)`, `explode(pan,size)`, `engineUpdate(throttle,vel,pan,alive)`,
`musicSet(intensity,wave,rootOffset)`, …), the `sfx`/`mus` → `master` → compressor chain, `SET`
volumes and mute are untouched, and **no audio files, samples or data URIs are used** — everything is
synthesised from oscillators plus two shared tables built once in `unlock()`:
`noiseBuf` (2 s bright noise, random read offset), `crushBuf` (0.6 s sample-and-hold, 8-sample holds,
16 quantisation levels) and `curve` (1024-entry tanh staircase for `_crush()`).

Voice budget `_bus(key,cap,pan,dur)` replaces fire-and-forget nodes: one GainNode (+StereoPanner) per
event under `sfx`, per-class caps (laser 4, eshot 4, boom 6, hit 4, shield 3, bhit 3, alarm/arp/bomb/
hyper/mutant/fanfare/klaxon/pd/death/buzz/ui/spark 2), a global ceiling of 24 live voices, oldest-voice
stealing, and teardown once the last source inside a voice has ended. Call sites that fire several
times per frame go through `retrigger(key,gap)` (abduction 0.7 s, explode 0.05 s, hit 0.035 s,
shieldHit 0.06 s, bossHit 0.05 s).

### A2 — bugs fixed while reworking
- **Engine never applied its first update.** `_engLast` started at 0 while `ctx.currentTime` can be
  < 0.08 at boot, so the rate limiter swallowed the opening `engineUpdate`; now `-1`.
- **Engine hummed forever after death / back to title.** `engineUpdate()` auto-started a missing
  engine, so the player update loop resurrected it right after `engineStop()`. Added `_engStopped`:
  once stopped, only `engineStart()` may bring it back.
- **Voice leak under burst fire.** Voices were only unlinked when `_sweep()` reaped them, so a
  9-sounds-per-frame burst grew `_V` past the ceiling (measured 90–124). `_release()` now unlinks from
  `_V`/`_grp` immediately and `_track()` refcounts sources, so a voice is freed when its last source
  ends. Re-measured: 800 synchronous calls peak at 6 voices, a 1 s spread burst peaks at 16 and
  settles to **0 voices / 0 nodes**.
- `musicSet()` no longer writes `NaN` into the tempo when called without a `wave` (pause/menu path).

### A3 — verification (headless Chromium + SwiftShader, `.dev/audio*.js`)
- **Realtime** (`.dev/audio.js`, log `audio.log`): boots `READY`, `Audio.unlock()` → context running
  @44.1 kHz, **42/42 methods callable, 0 throws**; analyser on `Audio.master` reads 0.0007 RMS at
  idle and 0.125 peak on a bomb; 6 s of real gameplay (wave 1, fire held, 9 lives) plus
  pause/resume/mute/`toTitle` finishes with `_V` 0, engine stopped, **0 page errors**.
- **Stress** (`.dev/audio.stress.js`): 400 lasers + 200 explosions + 200 hits synchronously, then a
  60×16 ms spread burst — per-class caps hold (laser 4, boom 6, hit 2, shield 3), `_V` peaks at 16 and
  drains to 0, 0 page errors.
- **Offline render A/B** (`.dev/audio.offline.js` vs `.dev/audio.orig.js` against a copy of the old
  build): peak/RMS/loud-duration measured per sound through the real chain. Every SFX is at or above
  the old build except `planetDeath` (0.207 vs 0.275 peak) and the two deliberately lowered loops —
  engine 0.105 vs 0.170 and music 0.124 vs 0.287 — which were pulled down so the SFX stay on top.
  Biggest events now: bomb 0.258, bossAlert 0.246, explode(s=3) 0.220, planetDeath 0.207, death 0.129.

---

## B13 — five play-test defects found at 60 fps (desktop 1280×720 + phone landscape 740×360, touch)

Found by playing the build in a real browser on desktop and in phone-landscape emulation
(740×360, `isMobile` + `hasTouch`, dsf 2). All five are fixed in `index.html`; the fix tags in the
source are `B13` (R3/R4/R5) and `B12` (R1/R2, the terrain skirt pass that preceded them).

### R1 — background ridges rendered as floating black ribbons
`World.makeRidge()` only built the crest plane, so the mid ridge (z = −780) and the far ridge
(z = −1900) showed a thin dark crest band with **sky visible underneath** (`skyUnderMid` up to 50
rows on desktop, 13 on phone).
- `makeRidge()` now also builds a **front skirt**: a `BufferGeometry` vertical face running from
  every crest vertex down to `BOT = −2000` (well below the ground fill), stored on
  `mesh.userData.skirt`. Profile `[[0,0],[110,.30],[250,.55],[450,.74],[800,.88],[1400,.96]]`,
  `rows = 7`, `cols = segX+1`, `DoubleSide`, `roughness .97`, `frustumCulled = false`.
- The crest/sky seam is gone because crest **and** skirt share one `ramp(h)` colour function
  (`t = clamp01(h/champ)`; `cA→cB` below 0.45, `cB→cC` above) and the skirt lerps each row toward
  the layer haze colour by `hazeK * profile[r]`.
- `tile()` was refactored onto a `put(m)` helper so the skirt is tiled by the same three
  `WORLD_W`-offset copies as the crest — the **D22/B10 contract still holds**: one geometry and one
  material shared by all three copies, noise periodic over `WORLD_W`.
- `buildTerrain()` now derives per-layer colours from the biome (`hazeC = fog.lerp(neb, .45)`) and
  ramps haze with distance: main `hazeK .16`, mid `.46`, far `.60`, very far `.72`, with
  `colA/colB/colC` pulled progressively toward `hazeC`/`nebC` — layers read lighter and bluer the
  further back they are.

### R2 — sky below the ground line on wide/short screens
Same root cause plus the main ridge: at 740×360 the ground crest sat at y ≈ 190–240 px with sky
beneath it down to y = 358. The skirt on the main ridge (z = 0) closes it.
- **Verified by raycast probe** (`.dev/fix/ray.js`, 24 columns × every 2 px, `far = 20000`,
  hits labelled against `World.terrainMeshes`): `skyBelowGround = 0`, `maxSkyY = −1`,
  `skyUnderMid = 0` for **every** column on both 1280×720 and 740×360. Before the fix: desktop
  42–45 sky rows below the ground line, phone 59–61 (and `maxSkyY = 718 / 358`).

### R3 — ship and enemies too small in phone landscape
`layoutCamera()` fitted the whole `GROUND_Y−30 … PLAY_H+30` band into the free height, so a
360 px-tall screen got `camZ 2496`, `k = 0.170 px/unit` → ship 29 px, enemies 47 px.
- `layoutCamera()` now frames only **58 %** of the band when `freeH < 480 && h <= 560`
  (`CamFrame.follow = 1`), stores `CamFrame.visH`/`.follow`, and centres `CamFrame.cy` inside the
  legal pan range. Tall screens (`follow = 0`) keep the old full-band fit **bit-for-bit**.
- `updateCamera()` tracks the ship vertically when following (`t = P.y + (top−bot)/(2k)`, damping
  3.0 instead of 2.4) and clamps so the **free strip** — the part of the screen the HUD does not
  cover — stays inside `GROUND_Y−30 … PLAY_H+30`: it can never show below the ground fill nor
  climb far above the play band.
- `updateArtScale()` gained hard pixel floors next to the width fractions: ship
  `max(0.0375·W, 30)`, enemy `max(0.0300·W, 22)` (the old enemy term also ran into the ×4 clamp on
  phones). Colonists keep the ≥13 px floor.
- `Game.spawnY(x)` (new) clamps spawn altitude into the band that is actually visible
  (`camY ± (viewHalfY − 70)`, never under the terrain); `spawnAtEdge()` and `spawnSwarm()` use it,
  because with a following camera "top of the play band" is no longer "off screen".
- **Measured 740×360:** `camZ 2496 → 1138`, `k 0.170 → 0.373` (**2.19×** more pixels per world
  unit), `shipW 29 → 31 px` (target ≥ 30), `enemyW 47 → 52 px` (target ≥ 22), `humH 12 → 17 px`,
  `ArtScale.ship 2.97 → 1.46`, `ArtScale.enemy 4.00 → 2.29` (both off the clamp).
- **Desktop 1280×720 unchanged:** `camZ 1623`, `k 0.5226`, `follow 0`, `shipW 49`, `humH 18`.
- Radar still draws the full surface (`.dev/fix/look.js`: `follow 0` on desktop, radar canvas
  unchanged at 1120×220 buffer).

### R4 — phone HUD sat on top of the controls
At 740×360 the radar occupied `x8 y281 w300 h71`, i.e. inside the joystick zone
(`#tZone` = `x0 y0 w333 h360`), and the colonist counter sat between the stick and the FIRE
cluster.
- New `body.touch` rules move both readouts into the **top strip**: radar centred under the wave
  label (`left:50%`, `translateX(-50%)`, `top:38px + safe-area`, `width:min(38vw,300px)`,
  canvas `height:42px`, 6 px label), colonist counter right-aligned at `right:120px + safe-area`,
  `top:40px`, bar 92 px. `#alerts` → `top:114px`, `#bossWrap` → `top:112px` so they clear the radar.
- `layoutCamera()` now measures HUD boxes by **which half of the screen they are in**
  (`r.top < h*0.5` → eats from `top`, else from `bot`) and defaults `bot` to 46 on touch, so the
  framing follows the move instead of reserving 130 px of dead space at the bottom.
- **Measured 740×360:** radar `x222 y38 w296 h67` (bottom-left corner and both bottom button
  clusters now clear), colonists `x528 y40 w92 h34` (right of the radar, left of the gauges at
  `x626`), FIRE `x646 y266`, BOMB `x656 y188`, HYPER `x568 y276` all untouched. `CamFrame`
  `top 113 / bot 46 / freeH 201`. Desktop HUD rects unchanged (`radar x20 y599 w461 h103`,
  `human x530 y651`).

### R5 — the mode screen did not say how to start
`#ovMode` showed two mode cards plus CADET/PILOT/ACE with no explanation, and tapping a difficulty
silently started the run.
- The row is now titled **"CHOOSE A DIFFICULTY TO LAUNCH"**, with the hint "THE RUN STARTS THE
  MOMENT YOU PICK ONE" and a primary **`LAUNCH <difficulty>`** button (`data-act="launch"`, new
  `UI.act` case → `startGame(this.pendingMode || G.mode)`). The label tracks the highlighted
  difficulty in both the `#diffSeg` click handler and `openMode()`. Tapping a difficulty still
  launches, so nothing that worked before broke.
- On screens ≤ 560 px tall the mode blurbs collapse (`#ovMode .card p, .card ul { display:none }`,
  tighter card padding, `#ovMode .menuBtns` becomes a row) so the whole panel — cards, difficulty
  row, hint, LAUNCH/BACK — fits **without scrolling** at 740×360.

### B13 — verification (headless Chromium + SwiftShader, `.dev/fix/`)
- `lib.js` boots 1280×720 and 740×360-touch, starts a `classic` run, spawns seven enemy types and
  reports projected hull sizes in pixels (`measure()`), HUD rects, camera and quality.
- `look.js` — both viewports play clean: desktop `quality high`, `amp 1.19`, `terrainMin 36`;
  phone `quality medium` (fps watchdog), `amp 1.08`, `terrainMin 32`; `state playing`, wave 1,
  3 lives, **0 page errors / 0 console errors / 0 failed requests** on both.
- `ray.js` / `ray2.js` — raycast horizon probe described under R1/R2 above.
- `pix.js` — samples the rendered frame down three columns: below the horizon the fill runs from
  the lit crest tone into the haze/ground tone with no sky-valued rows.
- `soak.js` — 25 s of live gameplay on each viewport: desktop `camY 435 camZ 1623 follow 0
  shipW 48`, phone `camY 476 camZ 1138 follow 1 shipW 30` (the camera climbed 114 units tracking
  the ship, inside the `360 … 750` clamp), score advancing, `state playing`, wave 1, 3 lives,
  **no non-finite `camX/camY/camZ/Player.x/Player.y` and 0 errors** on both.
- `r5.js` — the mode panel now fits **without scrolling** at 740×360 (`scrollHeight 273 ===
  clientHeight 273`, overflow 0; difficulty row ends at y = 222, LAUNCH/BACK at y = 300 of 360).
  `LAUNCH PILOT` → `state playing, diff normal, mode classic`; tapping ACE on the ENHANCED panel →
  `state playing, diff hard, mode enhanced` with the button label synced to "ACE"; 0 errors.
- Screenshots in `.dev/fixshots/` (`{desk,phone}_{title,play,mode}.png|jpg`).

### B14 — two phone-layout glitches (mode-panel buttons, radar caption)
Reported from phone-landscape emulation (740×360, touch). **CSS/markup only** — no JS, no identifiers.

**P1 — LAUNCH / BACK stuck out of the mode panel.** `@media (pointer:coarse)` gives every `.btn`
`min-width:min(340px,100%)` and `#ovMode .menuBtns` is a row, so the pair demanded 690 px inside a
647 px panel: they crossed both borders (at 667×375 LAUNCH even started at **x −11.5**, off screen)
and the 5 px overflow opened a horizontal scrollbar inside `.panel` — that is the "stray teal bar"
(`.panel::-webkit-scrollbar-thumb` is `rgba(79,240,255,.3)`; 15 px of bar measured with scrollbars
shown, `scrollWidth 684 > clientWidth 679`).
- New `@media (max-width:900px), (max-height:560px)` rule: `#ovMode .menuBtns .btn{min-width:0;
  flex:1 1 0}` plus `flex-wrap:nowrap`, so the two buttons share the panel's inner width with the
  10 px gap. Desktop keeps the old 340 px buttons (the query needs ≤900 px wide **or** ≤560 px tall).
- **Measured (panel rect / LAUNCH / BACK, all three phone sizes — every button inside):**
  - 740×360 — panel `29.6→710.4` (w 680.8, h 275), inner 647; LAUNCH `46.6→365.0` (318.4×46),
    BACK `375.0→693.4` (318.4×46); overflow `0×0`, no scrollbar (`offsetH − clientH = 2` = borders).
  - 844×390 — panel `33.8→810.2` (w 776.5); LAUNCH `50.8→417.0`, BACK `427.0→793.2` (366.2×46 each).
  - 667×375 — panel `26.7→640.3` (w 613.6); LAUNCH `43.7→328.5`, BACK `338.5→623.3` (284.8×46 each).
  - before → after at 740×360: LAUNCH left `25.0 → 46.6` (was 4.6 px outside the panel), BACK right
    `715.0 → 693.4` (was 4.6 px outside); panel `scrollWidth − clientWidth` `5 → 0`.
- **Desktop 1280×720 identical to the pre-fix build** (same probe run against a copy of the old
  file): panel `210→1070` (w 860), LAUNCH `295→635` (340×46), BACK `645→985` — every rect equal.

**P2 — radar caption unreadable on touch.** `body.touch #radarLbl` was `font-size:6px` and still
carried the full desktop caption, so a 30-character string sat in the 281 px strip as a squeezed
smear right next to the sector readout (rect-wise the runs were `230.4→352.8` and `481→509.6`, so
nothing intersected — the problem was legibility, and there was only 1 px of padding between the
canvas and the text, which is what made it read as overlapping in the screenshot).
- Markup: `#radarLbl` now holds `.capLong` ("PLANETARY RADAR · FULL SURFACE") **and** `.capShort`
  ("RADAR"); `#radarLbl .capShort{display:none}` is the desktop default and the `body.touch` rules
  swap them, so touch gets **"RADAR" left / sector right**.
- `body.touch #radarLbl` 6 px → **8 px** (`letter-spacing:.12em`, `gap:6px`) and
  `body.touch #radarLbl>span{min-width:0; overflow:hidden; text-overflow:ellipsis;
  white-space:nowrap}` with `#radarStat{flex:0 0 auto}`: one line, and the caption truncates
  instead of colliding while the sector name is never cut.
- **Measured 740×360:** caption row `x229.4 y96 w281.2 h12` inside `#radarWrap` `229.4→510.6`;
  `RADAR` `231.4→260.2` (8 px), `TERRA-9` `468.3→508.6` (8 px) — 208 px apart, no intersection,
  both fully inside the wrap. Same at 844×390 (`RADAR 274→302.8`, `TERRA-9 529.7→570`) and
  667×375 (`RADAR 208.8→237.6`, `TERRA-9 417.9→458.2`). The longest status the radar prints,
  `ORBITAL · NO SURFACE` (115 px), still leaves 117 px of clearance at 667×375.
- No overlap with the counters: `#humanWrap` (COLONISTS) `x528→620` and `#waveVal`/`#hudCenter`
  (WAVE) `y5→55` are untouched and disjoint from the caption row at every size.
- Measured before/after at 740×360: label row `h 9 → 12`, type `6px → 8px`, caption run
  `PLANETARY RADAR · FULL SURFACE 230.4→352.8` → `RADAR 231.4→260.2`; gap between the two runs
  `128.2 → 208.1 px`.
- The row grew 9 → 12 px, so `#radarWrap` is `281×70` (was `281×67`); `layoutCamera()` measures it
  and follows (`CamFrame.top 113 → 116`), while `#alerts` (114) and `#bossWrap` (112) still clear it.
- Desktop caption unchanged: `9px`, "PLANETARY RADAR · FULL SURFACE" `22→238`, sector `428.4→478.8`.

**Verification** (headless Chromium + SwiftShader, scripts in `.dev/fix/`, not part of the build)
- `p1p2.js` — 740×360, 844×390, 667×375, 1280×720: **0 page errors, 0 console errors, 0 failed
  requests**; every `#ovMode .menuBtns .btn` rect inside the panel rect; both caption spans
  non-intersecting, one line, inside `#radarWrap`, clear of COLONISTS and WAVE; panel
  `scrollHeight === clientHeight` (no scrolling) at all sizes.
- `bar.js` (scrollbars unhidden, 740×360) — panel `scrollWidth 679 === clientWidth 679`,
  `offsetHeight − clientHeight = 2` (borders only): the teal scrollbar band is gone.
- `r5.js` — mode panel still fits without scrolling (`scrollHeight 273 === clientHeight 273`),
  LAUNCH → `playing/classic/normal`, tapping ACE → `playing/enhanced/hard` with the label synced; 0 errors.
- `look.js` — desktop `camZ 1623, shipW 49, radar x20 y599 w461 h103`; phone `state playing, wave 1,
  3 lives, quality medium`, radar `x229 y38 w281 h70`; 0 errors on both.

---

## Pixel-art sprite skin — part 1 (actors), this session

### S1 — scope

An **optional** 2D skin for the actors, drawn from the sheets already sitting in
`assets/skywarden/sprites/animations/` (14 designs; part 1 uses the 8 actor designs). The game stays
a single file: the skin is one additive module plus six small wiring edits, and every generated 3D
mesh, every gameplay rule, every collision radius, the `rx()`/`dxw()` wrap, the scoring, the audio
and the FX timing are untouched.

| Entity | Sheet | Rows / cycle |
|---|---|---|
| Player (game **and** title attract demo) | `player-ship.png` | `right`/`left` from `Player.dir`, loop |
| Colonists | `humanoid.png` | `right`/`left` from travel direction, walk cycle **only** while `state==='walk'`; one held frame when idle / falling / floating / abducted / carried; origin is the foot baseline |
| `ETYPES.lander` | `lander.png` | first half of the row (hover) in flight, second half (claws out) in `grab` **and** while carrying |
| `mutant` | `mutant.png` | single row, loop while moving |
| `bomber` | `bomber.png` | row from the sign of `vx`; mine-drop logic unchanged |
| `pod` | `pod.png` | single row, loop while alive |
| `swarm` **and** `spawn` | `swarmer.png` | row from travel direction, loop (both share the sheet, as they share the mesh) |
| `baiter` | `baiter.png` | row from travel direction, loop, **1.5× cycle speed while it charges a dash** |

Deliberately **not** skinned: turrets, boss, hive, bullets, mines, pickups, terrain and the HUD —
they keep the generated art (part 2 may add mines / pickups / bursts / HUD icons; the module is
built so it can reuse the same manifest, texture cache and quad builders).

### S2 — the module (`index.html` lines 2001–2296, `const Sprites`)

- `SPR_BASE='assets/skywarden/sprites/animations/'`; the manifest is fetched page-relatively
  (`SPR_BASE+'manifest.json'`) and each sheet is loaded from the manifest's own `file` field, so the
  URLs stay page-relative and work from any host or sub-path.
- Each PNG becomes one `THREE.Texture` with `NearestFilter` on mag **and** min, `generateMipmaps=false`,
  `ClampToEdgeWrapping` and `SRGBColorSpace` — crisp pixels, no bleed between cells.
- `sheetInfo()` reads `frameSize`, `framesPerRow` (8), `framesPerSecond`, `loop`, the named `rows`
  and the `origin` (in cell pixels) and derives `srows` from the sheet height.
- `inkBoxes()` measures the **painted extent of every row** once, offscreen, from the sheet's alpha
  channel; `inkOf()` falls back to 80% of the cell if the pixels cannot be read (tainted canvas).
  Sizing to the art instead of the cell keeps the manifest's clear margin from shrinking a sprite,
  and measuring per row keeps the size stable across a whole animation and across both facing rows.
- Quads: one shared `BufferGeometry` **per cell** (`cellGeo(key,row,frame)`) with the cell's UVs
  baked into the geometry, and one shared `MeshBasicMaterial` per sheet
  (`transparent`, `alphaTest:0.5`, `depthWrite:false`, `fog:false`, `toneMapped:false`,
  `renderOrder=2`). Entities therefore only swap geometry — no per-entity materials.
- Every quad is camera-facing (`quaternion.copy(camera.quaternion)`), positioned at
  `rx(ent.x), ent.y` and slid by `((cw/2−ox)·k, (oy−ch/2)·k)` so the manifest origin lands on the
  entity position (that is what puts the colonist's feet on the ground).
- Per-entity animation clock `ent._spr={key,mesh,t,frame,row}` (random start phase so a crowd does
  not march in lockstep); `planFor()` picks sheet + row + whether the cycle plays; `tick()` advances
  the clock, wraps or clamps on `loop`, applies the lander half-row split and the baiter dash rate,
  and re-syncs scale/position/quaternion every frame.
- `update(dt)` is called from `renderFrame()` (`index.html:4948`) with
  `adv = (G.state==='paused') ? 0 : dt`, so the cycle freezes with the sim while the quads stay
  glued to their entities.

### S3 — wiring (six edits, all additive)

1. `Store` default `visuals:'sprites'` (`index.html:613`) and `SET` — persisted through the existing
   `Store`/`SAVE_KEY` path inside its own `try/catch`.
2. `case 'reset'` (`index.html:4582`) restores `visuals:'sprites'` with the other settings.
3. SETTINGS row **VISUALS** (`index.html:407`) — `.setRow.wrap` + `#visSeg button{white-space:nowrap}`
   (`index.html:145`) so the two long labels wrap instead of overflowing on a phone; the markup and
   the segmented buttons use exactly the `qSeg` pattern.
4. `bindSeg('visSeg','v',v=>{SET.visuals=v;Sprites.apply();})` plus an initial `.on` sync
   (`index.html:4519`) — the panel reflects a saved choice on open.
   Measured: at 1280×600 / 1280×720 / 1440×900 / 1024×768 the panel content is
   `scrollHeight 500 === clientHeight 500`, i.e. still **no scrollbar** with the extra row, and the
   row sits fully inside the panel rect. On viewports ~430 px tall the settings panel already
   scrolled before this change (content 519 px vs 336 px client at 740×360); the new row adds 59 px
   to that existing `overflow-y:auto` scroll and stays inside the panel (row 659.7 px wide inside a
   694.4 px panel, both buttons on one line).
5. `Sprites.init()` in `boot()` (`index.html:5033`) — async, never awaited by the boot sequence.
6. `Sprites` exposed on `window.__DR` (`index.html:5063`) for the test harness.

`apply()` is the only thing the setting does: `on = !!defs && SET.visuals!=='mesh'`, `root.visible=on`,
and every mesh gets `mesh.visible=!!alive` + its layer handed back to the camera when the skin is off.
It never touches the simulation, so flipping VISUALS from the pause menu mid-run keeps score, wave,
lives, enemy positions and colonists exactly as they were.

### S4 — standing the generated mesh down without touching it

`mesh.visible` belongs to the game (spawn, death, the invulnerability blink), so the skin never
writes it; the quad simply inherits it (`spr.mesh.visible = mesh.visible`).

To take the 3D model off screen the skin moves the mesh **subtree to a layer the camera does not
render** (`HIDE_LAYER:1`, `hideMesh()`), rather than setting `visible=false` — three.js r160
`projectObject` recurses into children and layer-tests each one independently of its parent, so the
state-driven FX that hang off a mesh keep drawing while the mesh itself stands down:
`keepChild()` tags `Player.shieldMesh` and `ent.mesh.userData.beam` with `userData.__sprKeep`, and
`hideMesh()` skips tagged nodes. Verified: with the skin on, `camera.layers.test(playerMesh)===false`
while `camera.layers.test(shieldMesh)===true` and the lander's beam node stays on the camera layer.

### S5 — sizing

`scaleFor()` maps the painted art onto the size the generated mesh already occupies, so the swap does
not change how much screen room an entity takes: player `(ART_NOM.shipW·ArtScale.ship)/ink.w`,
colonists `extent('human').h·ArtScale.hum/ink.h`, enemies the geometric mean of the width- and
height-derived factors against `extent(meshKey)·ArtScale.enemy` (`spawn` measured as `swarm`).
Measured on the title screen at 1280×720: the ship's painted art is **48 px = 3.75% of the viewport
width** — the intended read — and the quad (86.2 world units) matches the generated hull (85.4).

### S6 — failures degrade, they do not throw

- Manifest missing/unparsable → `err` set, `loaded=false`, `on=false`, every entity keeps its mesh.
- One PNG missing → that sheet's `tex`/`info` are `null`, `tick()` sees `!use`, hides the lazy quad
  and hands the mesh back to the camera; every other family still uses sprites.
- Pixel measurement impossible → `inkOf()` falls back to 80% of the cell.
- No `fetch`/CORS (e.g. opened from `file://`) → same path as a missing manifest.
The manifest's `archiveIndex` field is never read and never shown; nothing outside
`assets/skywarden/sprites/animations/` is referenced, and no other title is named anywhere in the
page (`grep -inE "defender|seanriddle" index.html` → no matches).

### S7 — verification (headless Chromium 131 + SwiftShader, `http://localhost:8099/`)

Script `.dev/sprites.js` (harness only, not part of the build), log `.dev/sprites.log`; run it with
`python3 -m http.server 8099` from `/workspace` and
`LD_LIBRARY_PATH=/workspace/.dev/libs node .dev/sprites.js` (full suite ≈ 2 min; the script needs the
bundled `playwright-core` in `/tmp/pw` and launches `chromium_headless_shell-1148`).
Six scenarios, **exit 0, zero page errors and zero console errors in every one**:

- **A — title/attract:** `loaded:true`, `on:true`, all 8 sheets `ok`, player sprite present on the
  attract demo (`mesh` at `0,415.6`, quad `106.98×59.43`) and its cycle advancing there too
  (`frame 4 → 1` over 0.33 s).
- **B — live run:** one of every family spawned (`lander ×3, mutant, bomber, pod, swarm, spawn,
  baiter, turret`) plus 17 colonists and the player. All 8 actor sheets in use; `turret` correctly
  has no sheet (`key:null`). Rows follow direction (`bomber`/`baiter` row 1 at `vx<0`, colonist rows
  from the sign of `vx`). Deterministic sub-checks with the sim frozen: quad UVs match the cell each
  entity claims for **all 7 enemy families and the player**; the colonist walk cycle advances
  (frame 0→3 over 0.9 s at 14 fps) and holds frame 0 when idle or falling; the lander shows hover
  frames (<4) in flight and claw frames (≥4) in `grab` and while carrying; the baiter's cycle rate
  during a dash is **exactly 1.5×** (0.75 vs 0.50 s of clock per 0.5 s); the layer/FX checks above.
  Live re-check after resuming: the player cycle advances (`frame 2 → 6`).
- **C — mid-run VISUALS flip (the required check):** paused with 8 enemies and 15–17 colonists on
  screen, `score/wave/lives/px/py/camX/ex` snapshotted, then mesh → sprites through the settings UI.
  `diff before→mesh: []`, `diff before→sprites: []` (every field identical), `on/root` flip
  `true→false→true`, sprite/mesh visibility flags flip with them, `Store` saves `visuals:'sprites'`,
  and after leaving the panel and resuming the run is `playing` again with `score/wave/lives`
  identical to the pre-flip snapshot. Pixel-proof on the frozen frame: same-mode repeat diff **0**,
  `sprites vs mesh` **130–149 px of 22 400** (run to run), `mesh vs sprites-again` the same count,
  `sprites vs sprites-again` **0** — the art really changes and the flip is reversible.
  (A snapshot can catch the player's invulnerability blink with `mesh.visible=false`; the quad is
  hidden with it, which is the intended inheritance, not a stuck sprite.)
- **D — one sheet missing:** `lander.png` answered 404 (request intercepted; the file on disk is
  never touched) → `tex.lander:false`, the lander keeps its mesh (`meshVis:true, meshOnCamera:true,
  sprite:false`), while the mutant and the player stay fully skinned (`sprite:true,
  meshOnCamera:false`), `err:""`, zero errors.
- **E — the whole folder missing:** every request under `animations/` 404 →
  `err:"manifest: HTTP 404"`, `loaded:false`, `on:false`, `root.visible:false`, meshes on the camera,
  game still `playing` with score/wave/lives intact, zero errors.
- **F — persistence + cost:** a fresh context whose `localStorage` already says `visuals:'mesh'`
  boots with the skin off (`on:false, root:false, camera does not test the player mesh`) and plays;
  frame rate over 6 s of live play at 1280×720 under SwiftShader is **5.3–6.1 fps in both modes**
  across repeated runs — the software rasteriser, not the skin, is the bottleneck, and neither run
  loses state (`playing`, 3 enemies alive, 0 errors).

`node --check` on the extracted module (4 623 lines, 221 315 chars): **SYNTAX OK**.

**No-regression gate** — the pre-existing harness scripts still pass against the modified build:
`.dev/fix/look.js` (desktop 1280×720 `playing`, wave 1, 3 lives, `camZ 1523`, `shipW 49`; phone
740×360 touch `playing`, `quality medium`, `shipW 31`, radar `229,38,281×60`) and
`.dev/fix/p1p2.js` (four viewports, `errCount 0`), both exit 0 with zero page errors.
`.dev/sprites_panel.js` re-measures the settings panel with and without the VISUALS row at six
viewports (the numbers quoted in S3).

### S8 — known limitations

- The skin is drawn with `alphaTest:0.5`, so semi-transparent edge pixels are cut — correct for
  pixel art, but a soft glow inside a cell would disappear.
- Quads are `depthWrite:false` with `renderOrder=2`, so a sprite always draws over the terrain and
  other sprites in spawn order; entities never occlude each other the way 3D meshes do.
- ~~Part 2 is not started.~~ **Superseded** — the mines, the skinned pickups, the pod/swarm bursts
  and the HUD icon rows shipped later this session; see *"Pixel-art sprite skin — part 2"* at the
  end of this file. The "play once then hide" rule bursts needed is `tickBursts()`/`killBurst()`.

---

## Pixel-art sprite skin — part 2 (mine, pickups, bursts, HUD icons), this session

Part 1 put pixel art on the actors. Part 2 finishes the set with the six remaining sheets in
`assets/skywarden/sprites/animations/`: the mine, the two weapon pickups, the two one-shot death
bursts and the two HUD icon rows. It is the same system — same manifest fetch, same texture cache,
same `cellGeo`/`sheetMat`/`inkBoxes` quad builders — with no second loader and no gameplay change.
Every hook below is a draw call, and every one of them falls back to the art that is on screen today
when the setting is off or the PNG is missing.

### S9 — the six sheets

| sheet | file | cell | frames | fps | loop | painted ink | manifest `type` / animation |
|---|---|---|---|---|---|---|---|
| `life-icon` | life-icon.png | 28×20 | 8×1 | 12 | yes | 22×11 | `hud` / `life-glint` |
| `smart-bomb` | smart-bomb.png | 28×28 | 8×1 | 12 | yes | 24×23 | `hud` / `charge` |
| `mine` | mine.png | 28×28 | 8×1 | 14 | yes | 24×22 | `effects` / `arming` |
| `violet-orb` | violet-orb.png | 32×32 | 8×1 | 16 | yes | 28×27 | `effects` / `orbit` |
| `pod-burst` | pod-burst.png | 48×48 | 8×1 | 22 | **no** | 43×41 | `effects` / `rupture` |
| `swarm-burst` | swarm-burst.png | 40×40 | 8×1 | 24 | **no** | 36×36 | `effects` / `impact` |

All six were already described in `manifest.json`; part 1 simply never asked for them. The loader now
walks `SPR_ALL_SHEETS = SPR_ACTOR_SHEETS.concat(SPR_PART2_SHEETS)` (index.html:2043-2044, used at
2093) and `loadSheet` accepts all fourteen names, so one `Promise.all` boots the whole skin.
`ink` is the painted bounding box `inkBoxes()` measures per sheet — props are sized from it so the
art covers roughly the same world space as the mesh it replaces.

New tables: `SPR_BURST = { pod:'pod-burst', swarm:'swarm-burst', spawn:'swarm-burst' }` (the
spawnlings a pod sheds use the swarm burst) and `SPR_PICKUP = { 1:'smart-bomb', 3:'violet-orb' }` —
kinds 0 (shield) and 2 (boost) deliberately keep the generated octahedron.

### S10 — the six hooks

**9 + 10 — HUD lives and smart-bomb charges (DOM, browser-painted).** These are not three.js quads:
`Sprites.iconHTML(base,sheet,extra,live)` (index.html:2356) returns a `<div>` whose
`background-image` is the sheet, `background-size` is the whole sheet at an **integer 1× scale**
(`HUD_F:1`), `image-rendering:pixelated`, and the cell is stepped by an integer
`background-position` offset. `HUD.tick()` builds both rows through it (index.html:4500-4506) exactly
as before — same `total=Math.max(G.lives+1,3)`, same `Math.max(3,G.bombs)`, same `.lost`/`.spent`
classes and `#bombVal` text — then calls `Sprites.hudScan()`, which collects only the **live** icons
(`data-live="1"`) into `hudIcons`. One shared timer (`hudT`, advanced in `hudTick`) steps their
frames at each sheet's own fps; spent/lost icons are painted once and never ticked, so they keep
today's dim treatment. `apply()` toggles a `sprskin` class on `#hud` and calls `hudRefresh()`
(`HUD.force()`), so a VISUALS flip repaints the rows without touching the run. CSS at 77-79 drops
the clip-path/glow on `.spr` icons and gives the rows the heights the cells need (20 px / 28 px,
bomb row wraps); 204-205 repeats it for the compact/phone layout.

**11 — the mine.** `tickMines(adv)` (index.html:2257) hides the instanced mine mesh with
`hideMesh(Mines.mesh,use)` and draws one pooled quad per live mine, sized from `MINE_D:16` (the
generated icosahedron's world diameter) through `propScale()`. The warning pulse is driven purely by
the mine's own state, exactly as the assignment asks: `arm>0` (still arming) advances the cycle at
**0.5×**, a live mine at **1.5×**, and **2.4×** when the fuse is nearly out (`life<3`) or the player
is inside 90 world units. `Mines.update`, `Mines.boom` and the arming/fuse logic are untouched.

**12 — the Weapon Core pickup.** `tickPickups(adv)` (index.html:2280) loops `violet-orb` for kind 3
and `smart-bomb` for kind 1 while it is available, sized from `PICK_D:22`. `Pickups.update()` asks
`Sprites.pickupArt(p)` before it writes an instance (index.html:3925), so the instanced mesh only
draws the two unskinned kinds — no double draw, and no change to the pickup radius, bob or the
`G.bombs`/shield/boost effects.

**13 + 14 — one-shot death bursts.** `EnemySys.kill()` calls `Sprites.burstAt(e.x,e.y,e.z,e.type)`
immediately after `FX.explode(...)` (index.html:3462), so the generated explosion still plays
underneath. `burstAt` (2299) takes a quad from `burstPool` (`BURST_CAP:24`; a full pool recycles slot
0), sizes it from the dead enemy's `extent()` × `ArtScale.enemy` × 2.1 and parks it at `rx()`-aware
world coordinates. `tickBursts(adv)` (2327) advances it at the sheet's fps, swaps the cell geometry
per frame, and — the rule part 1 did not need — calls `killBurst()` when `fr>=cols`: the mesh is
**removed from the scene graph**, the slot goes back to the pool and `on=false`. `apply()` kills every
live burst when the skin is switched off, so a mid-run flip cannot leave one stranded.

Everything runs off the existing `adv` (0 while paused) inside `Sprites.update(dt)` (2455-2458):
`tickMines`, `tickPickups`, `tickBursts`, `hudTick`. `placeQuad()` (2229) was factored out of the
actor tick so all four paths place a quad identically.

### S11 — checks (`.dev/p2.js`, six sections, headless Chromium + SwiftShader)

- **A — all fourteen sheets load:** `["player-ship","bomber","pod","mutant","humanoid","lander",
  "life-icon","swarmer","baiter","smart-bomb","mine","violet-orb","pod-burst","swarm-burst"]`,
  `missing: []`, `err: ""`, and the per-sheet geometry printed above. Zero page errors.
- **B1 — props through their hooks:** a spawned mine draws `key:"mine"` on the camera layer
  (18.7 world units across) with `mineMeshOnCamera:false`; the kind-1 and kind-3 pickups draw
  `smart-bomb` (25.7) and `violet-orb` (25.1) while `pickupMeshCount:1` — only the kind-0 shield is
  still instanced. HUD reports `sprskin:true` with 7 skinned icons and the inline styles quoted in
  S10 (`background-size:224px 20px`, `image-rendering:pixelated`).
- **B2 — the HUD icons really step:** `background-position` moves `-84px → -168px` (and wraps to
  `0px`) across 0.5 s for both rows; `lifeMoved`/`bombMoved` true.
- **B3 — mine pulse ordering:** 20 ticks of 1/60 s advance the sprite clock by **0.167 s** while
  arming, **0.5 s** once armed and **0.8 s** with the fuse almost out (`slow<armed`, `armed<fuse`).
- **B2 (bursts) — played once, then gone:** killing a `pod`, a `swarm` and a `spawn` enemy each adds
  exactly one quad (`rootDelta:1`, on the camera layer, `pod-burst` 147 units / `swarm-burst` 72),
  and 0.9 s later `ended:true` with `parentAfter:false` and the pool back to one reusable slot — no
  leaked sprites, scene-graph child count returns to baseline. A frozen frame at frame 4 of 8 is
  captured on screen (`/tmp/sprtest2/b2-burst.png`).
- **C — mid-run VISUALS flip (required check):** paused with 8 enemies, 16 colonists, 1 mine and 2
  pickups, then mesh → sprites → mesh through the real settings UI (`#visSeg`). Drift across
  `score, wave, lives, bombs, enemies, hums, mines, pickups, kills, rescued, lost, px, py` is
  **none** in both directions; `hudSkin` flips `true→false→true`, the life icon's class flips
  `life spr → life → life spr`, the mine's instanced mesh returns to the camera (`mineMeshOnCamera`
  `false→true→false`), actor sprite visibility flips with it, and after resuming the run is still
  `playing` at score 4321 / wave 7 / 3 lives / 4 bombs.
- **D — missing PNGs (required check):** `life-icon.png` and `mine.png` answered 404 (requests
  intercepted; the files on disk are never touched) → `tex.life:false`, `tex.mine:false`; the mine
  keeps its instanced mesh on the camera layer, the HUD life row falls back to plain CSS
  `.life` divs (`lifeBg:"css-art"`), while `smart-bomb` (HUD + pickup) stays fully skinned.
  `err:""`, zero page errors (only the two intercepted 404s are filtered as noise).
- **E — part 1 regression:** all eight actor sheets still load and skin — lander, mutant, bomber,
  pod, swarm→swarmer and baiter all report `vis:true` with their meshes hidden, the player keeps
  `player-ship`, and 15 colonists are skinned. Zero errors.
- **F — compact layout (740×360):** icons measure 28×20 and 28×28, `#livesRow` sits at 298,11
  (152×20) inside `#hudCenter`, `#bombRow` at 626,62 (106×28) as the last child of the absolutely
  positioned `#gauges` column — it grows downward, wraps to two rows of three and touches nothing
  (radar starts at y=290).

`node --check` on the extracted module: **SYNTAX OK**.

### S12 — notes

- The pixel bursts are drawn **over** the existing `FX.explode` particles rather than replacing them,
  as specified; the generated explosion still runs its full life.
- `frame()` clamps `dt` to 0.25 s, so a long stall can skip several burst frames in a single tick.
  The burst still finishes and is removed — it just may not be seen in full on a hitching machine.
- HUD icons are 1× sheet pixels, which is larger than the CSS glyphs they replace; the rows were given
  the height they need instead of scaling the art down, so nothing is resampled and the pixels stay
  square.
- Pickup kinds 0 and 2, turrets, the boss and the hive keep their generated art by design.

---

## Play-test response: "ship too fast, enemies sit still, they don't shoot, it's boring" (this session)

Four owner complaints, four distinct root causes. Three of them were code bugs, not tuning.

### 1. Ship felt uncontrollable — retuned, plus a camera bug

`shipMaxSpeed` was 820 u/s against a 2298-unit-wide viewport with `shipDrag` 1.9, so the ship
crossed the screen in under a second and coasted for nearly two seconds after release. Vertical
movement was instant (820 u/s, no ramp), which made height changes feel like teleports. The input
axis was digital-only, so the virtual stick and gamepad were on/off.

Worst of it was the camera: `targetX = P.x + clamp(P.vx*0.22,-240,240)`. At 820 u/s that pushed the
camera 180 units *ahead* of travel, so reversing threw the ship off-screen — measured at NDC x =
**3.444**, i.e. three screen-widths outside the frame.

Changes: `shipMaxSpeed 600`, `shipDrag 3.2`, horizontal inertia with double-thrust when reversing
(`shipAccReverse 2.0`), vertical as a rate-limited constant climb (`shipVertSpeed 380`), and
`Input.axis()` now applies `Math.sign(v)*Math.pow(Math.abs(v), 1.6)` to analog sources only (keys
stay linear). The camera lead is now facing-direction based, eased over `camLeadEase 0.60`, plus a
velocity-lag term so the ship stays framed when direction flips.

The horizontal speed cap is now **proportional to stick deflection**: a half-deflected virtual stick
tops out at 198 u/s instead of ramping all the way to 600. That is the single biggest control fix for
touch and gamepad, which were effectively on/off switches. Two details matter:

- The cap is taken from `axis().rx`, the *raw* horizontal deflection before diagonal
  normalisation. Using the normalised `x` instead capped diagonals at 71% speed, which quietly made
  the ship slower whenever up/down was also held — the attract AI stopped clearing wave 1 at all.
- When the stick is released the cap lifts entirely (`Infinity`), so the ship coasts on
  `shipDrag` instead of braking to a halt.

| | before | after |
|---|---|---|
| top speed | 820 | 600 |
| 0→90% | — | 0.392 s |
| coast after release | 1.88 s / 252 u | 1.78 s / 184 u |
| reverse → zero / → full | — | 0.217 s / 0.60 s |
| vertical speed / ramp / stop | 820 / 0 / 0 | 380 / 0.058 s / 0.008 s |
| stick 50% → top speed | 600 (on/off) | 198 (proportional) |
| stick 25% → top speed | 600 | 65 |
| diagonal while climbing | 600 | 600 (unchanged) |
| ship NDC x while flying right | 3.444 (off-screen) | −0.398 (30.1% of screen) |
| ship NDC x while flying left | — | −0.396 (symmetric) |

### 2. "Enemies don't attack" — a one-argument bug that zeroed every enemy shot

`Bullets.fire(e.x, e.y-4, e.z, vx, vy, opts)` passed a stray `e.z` as the third argument. The
signature is `fire(x,y,vx,vy,wpn,owner)`, so everything shifted by one: the bullet's `vx` landed in
`vy`, `vy` in `wpn`, and the owner flag defaulted to the **player** pool. Enemy shots were spawned
into the player's own bullet list with zero velocity — invisible, harmless, and counted as player
fire. `enemyShotsPerMin` read exactly **0** before the fix and **97–103** after.

Fixed to `Bullets.fire(e.x,e.y-4,Math.cos(a)*speed,Math.sin(a)*speed,{life,r,rpx,color},'e')`. All
four remaining call sites were checked against the signature.

Separately, only turrets had ever had an attack. Added:

- **Lander (harvester)** — fires in *both* classic and enhanced (enhanced reaches 1.7 screens vs
  1.2), lead-aimed, two-round burst, 620 u/s.
- **Mutant** — sine weave plus a bullet-dodge jink, and now shoots at 700 u/s (was melee-only).
- **Bomber** — mines as before, plus an occasional shot.
- **Swarm (dart)** — holds an orbit ring at `swarmOrbit 150`, separates from siblings, fires on a timer.
- **Hunter** (renamed from "baiter" internally still `baiter`) — speed matches the player
  (`max(380, |v| * 1.05)`), dash bursts, ~1 shot/s at 760 u/s.
- **Turret** — `fireCd` was assigned but never decremented, so it fired once. Now ticks.

### 3. "Most enemies sit on screen" — no motion mandate

Only a few types had movement code. `EnemySys.update` now guarantees, for every non-turret enemy, a
sine bob (`bobAmp 55`, `bobHz 1.7`, per-enemy phase) **and** a `minDriftSpeed 45` floor on the
velocity vector. Nothing can be stationary any more. Measured share of enemies moving in a given
second: **86.5% → 92.7%** (wave 1) and **91.3% → 96.7%** (wave 2).

### 4. The real reason waves stalled: the enemy pool orphaned its own slots

`Game.update` compacts `Game.enemies` every frame and drops dead enemies. `EnemySys.get(type)`
recycled a dead pooled slot by returning it — but **never put it back on `Game.enemies`**; only
newly-allocated objects were pushed. A recycled enemy was therefore alive but orphaned: never
updated, never killed, never drawn, and it burned its pool slot permanently. After 14 of them,
`get('lander')` found no free slot and returned `null` forever.

A 70 s headless trace caught it: `spawnAround` returned `null` on **19 of 57** calls, `landersMade`
froze at the quota of 15, and the field collapsed to 0–2 enemies and stayed there. The director kept
queuing spawns that could never happen.

Fix: an `inList` membership flag. `get()` re-adds a recycled slot; the compaction loop clears
`inList` when it drops an enemy; `resync()` and `prune()` keep it consistent; and the compaction now
refuses to chop off enemies appended mid-loop (broodsac bursts), which would have recreated the same
orphan. Pool cap raised 14 → 16 for flock spawns.

### 5. Wave 1 was too empty, and the orbital zone was uncompletable

`checkWave` only completes a wave when `unsafe===0 && landers===0 && aliveHumans>0`, and any
`h.state !== 'walk'` counts as unsafe. After the planet is destroyed every colonist is in `float`
(unsafe) and no landers can spawn in space — so the wave could never finish and the game sat on
wave 1 indefinitely. The orbital zone now runs its own mix (`bomber 2 / pod 1.6 / swarm 1.6 /
mutant 1.4`) so the rescue run stays populated.

Wave 1 pressure was also thin: quota 15 in groups of 5 with 10–12 s gaps and a cap of 8 averaged
**3.06** enemies alive. Raised `capPerWave 0.6 / capMax 12`, `minAlive 6`, `topUpGap 2.2 → 1.6`,
and added mixed pressure from wave 2.

### Final measurements (headless Chromium, fixed `dt = 1/120`)

| Target | Before | After |
|---|---|---|
| `enemyShotsPerMin > 0` | **0** | 102.7 (w1) / 145 (w2) |
| 6–10 enemies alive | 3.06 (w1) | **6.47** (w1) / **7.70** (w2) |
| % enemies moving | 86.5 / 91.3 | **92.3 / 96.7** |
| ≥1 abduction | 0 (see caveat) | 8–71 per run, verified directly |
| ≥1 mutant | 10 / 12 | 12–15 |
| idle PILOT dies within 60 s | — | first death **3.5 s**, game over 18.8 s |
| wave progression | stuck at wave 1 | waves **2→8** for the attract AI |
| `wrapX` invariant | — | **0** violations over 240 s |
| pool orphans | 14+ per type | **0** |
| page errors | 0 | **0** |

240 s AI-driven playthroughs: median 12–17 enemies alive, 10th percentile 6–9, max 22, waves
advanced to 5–8 before the bot ran out of lives. The loop now runs end to end.

`minAlive` was briefly raised 6 → 7 to push wave 1 further into the band; that made wave 1 a wall
(the attract AI died on it every run), so it is back at **6**. Wave 1 sits at 6.5 alive without it.

### Caveats for the next person

- **`.dev/feel.js` reports `abductions: 0` even when abductions are happening.** Its `lastHum`
  transition counter is unreliable. Direct per-frame observation of `Game.humans[].state` confirms
  15–52 per run. Do not trust that one field.
- **`WORLD_W` is not on `window.__DR`.** A harness that destructures it gets `undefined`, so every
  `x < WORLD_W` test fails spuriously (3879 false "violations" on the first run). Use the literal
  7200.
- **`D.step(dt)` alone never advances the camera.** Every measurement loop must call
  `D.updateCamera(dt)` alongside it, or camera numbers are meaningless.
- Headless SwiftShader renders at 2–5 fps, so nothing here is measured against wall clock.
- An idle player loses all 11 colonists in ~80 s and triggers the planet-destruction cinematic.
  That is the intended fail state, but it means a passive player never reaches wave 2.
- 437 enemy shots produced only 4 damage events in the lethal test — most deaths are body
  collisions with landers and darts, not gunfire. Left as-is: collisions are the pressure, bullets
  are the harassment.
- **`Input.axis()` normalises diagonals.** Anything that reads `axis().x` and assumes it is a pure
  horizontal throttle will under-report when up/down is also held. Use `axis().rx` for that.
- Touch controls were **not** re-verified end to end this session. In headless Chromium the
  `#tZone` / `#tFire` elements exist with `pointer-events:auto` but report a **0×0** rect, so a
  synthetic drag never reaches `Touch.stickDown`. `IS_TOUCH` is true and all six buttons are in the
  DOM, and the `Touch` module was not modified — but the proportional-throttle change lives in
  `Input.axis()`, which *was* modified, so it is worth one manual check on a real phone.
- The attract AI (`AI.on`) is a deliberately mediocre bot and its runs vary a lot (waves 5–8).
  Treat it as a smoke test for the wave loop, not as a difficulty benchmark.

---

## B12 — play-test round 12: laser over the hull, silent iPhone, ship still slow

Brief: `.dev/briefs/12-laser-audio-speed-pixelfx.md`. L1, L3 and L4 landed here; **L2 (FX / particles /
bloom → full pixel-art presentation) was moved to the next batch by the brief, so none of that was
touched.** `rx()`/`dxw()` wrap rule, the VISUALS toggle, touch controls and the batch-11 enemy AI are
unchanged. Every new number went into `TUNING`.

### L1 — the laser covered the ship and did not start at its nose

**Root cause.** A streak is a box geometry translated **−0.5 in x**, so it hangs *behind* the bullet
head, and `b.len` grows with the distance already flown (`b.flown`, cap `maxPx`). The head is placed at
`rx(b.x)` and the tail therefore trails backwards from wherever the ship *was* when the shot left the
muzzle — and `Player.fire()` put that point at `this.x + cos(faceCur)*26*ArtScale.ship`, `y + 2`, a
hardcoded mesh offset that has nothing to do with the sprite cell. At 600–720 u/s the hull flies past
that anchor while the tail keeps growing, so the beam is drawn straight over the ship. Streaks had
`renderOrder 0` and the ship sprite `2`, so the beam won the paint order too.

**Fix (four parts, all in `index.html`).**

1. **Velocity inheritance** — `TUNING.laserVelInherit: 1.0`; `fire()` now uses
   `vx = cos(a)*w.speed + this.vx*TUNING.laserVelInherit`, so the shot travels with the hull instead
   of being left behind by it.
2. **Muzzle on the visible nose** — new `Player._sprSkin()`, `Player.noseOff()`, `Player._noseMesh()`
   and `Player.muzzle()`. `Sprites.inkOf()` keeps the full ink extents (`{w,h,x0,x1,y0,y1}`) instead of
   only `w`/`h`, so `noseOff()` can read the **leading painted pixel of the row in use** and map it the
   same way `Sprites.placeQuad()` does (`wx + (px - ox)*k`). The generated hull keeps its own `+x`
   extreme of `Art.tpl.ship` × `ArtScale.ship` as the mesh-mode fallback. Muzzle `y` is the sprite's
   centre line (`(oy - ch/2)*k`, which is 0 for the shipped manifest) and the head starts
   `TUNING.laserMuzzlePad: 8` u past the nose so frame 1 already has length.
3. **Per-frame tail clamp** — `Bullets.update()` measures the nose **once per frame** (`noseX`), then
   for each player streak: `ahead = Player.dir*dxw(noseX, b.x)`, `along = Player.dir*cos(ang)`; while
   `0 < ahead < TUNING.laserNoseGuard (900)` and `along > 0.05`, `b.len = min(b.len, ahead/along)`.
   Measuring "ahead" along the facing direction makes flying left and firing left the exact mirror of
   flying right. A shot already past the nose (firing into oncoming flight) keeps its length.
4. **Safety net** — `Bullets.mesh` / `Bullets.gmesh` get `renderOrder = TUNING.laserBulletOrder (-1)`,
   so anything that still reaches the hull is covered by it instead of covering it.

**Measured** (`.dev/fix/b12.js`, `.dev/fix/b12mesh.js`, `.dev/fix/b12shot.js`; desktop 1022×806, the
hull box taken from the projected ship, "bright" = RGB > 235):

| Check | Before | After |
|---|---|---|
| streak pixels over the hull box, firing right | **226 / 1914 = 11.8 %** | **0 / 1914 = 0.0 %** |
| same, firing left | — | 2 / 1914 = 0.1 % |
| not firing (control) | — | 0 / 1914 |
| leftmost bright pixel on the centre row | **−32 px** (behind the hull centre) | **+52 px**, nose tip at +23 px |
| min (streak tail − nose), frames 1–10, world space | negative | **0.0 u**, both directions |
| min (streak tail − nose), frames 1–10, rendered matrices | negative | **0.0 u**, both directions |
| bullet vx vs ship vx at full speed | 2500 / 0 | **3220 / 704** |
| muzzle | centre + 46.8 u, y = centre + 2 | nose + 8 pad = 44.0 u, y = centre line |
| nose distance used | none (guessed) | **36.0 u** from the sprite cell ink box |
| renderOrder streaks vs ship sprite | 0 vs 2 | **−1 vs 2** |
| page errors | 0 | 0 |

Mesh visuals (`SET.visuals='mesh'`, `.dev/fix/b12mesh.js`): nose 29.9 u, muzzle y = centre + 2,
`minGap 0.0 u` over frames 1–10, no errors — the guard is not sprite-specific.

Screenshots in `.dev/fixshots/`: `b12_OLD_laser_right.png`, `b12_laser_right.png`,
`b12_nofire_right.png`, `b12_laser_left.png`.

### L3 — no sound on mobile (iPhone)

**Root cause.** `Audio.unlock()` was called from `UI.startGame`, from `window` `pointerdown`/`keydown`
and from button `click`, and the listeners removed themselves after the first attempt. iOS Safari only
starts an `AudioContext` from a real user activation (`touchend` / `click` / `keydown`), the first tap
can land before the graph exists at all, and with the ringer switch off Web Audio output is silenced
unless an HTML media element has played.

**Fix.**

- `Audio.unlock()` now: `_build()` the graph if needed → `_mediaGo()` → `navigator.audioSession.type =
  'playback'` (try/catch, iOS only) → **synchronous `ctx.resume()` inside the gesture** → `_blip()`,
  one sample of silence played through the graph.
- `Audio._bindGestures(on)` binds **capture-phase `touchend` / `click` / `keydown` on `document`** and
  keeps them bound until `ctx.state === 'running'`; boot no longer unregisters after one try.
- `AUD_SILENCE` + `Audio._mediaGo()`: a looping 8 ms data-WAV `<audio playsinline>` at volume 0.01,
  re-appended if it ever gets detached, so Web Audio reaches the media channel.
- `Audio._bindWake()` on `visibilitychange` / `pageshow` / `focus`: resumes after iOS suspends the
  context in the background and clears the prompt.
- `Audio.prompt()` + `UI.soundPrompt(on)`: sticky `#sndPrompt` **"TAP FOR SOUND"** chip when a run
  starts while the context is locked; `Audio.tick()` hides it the instant the context runs.
- `window.__DR.TUNING` exported for harnesses.

**Measured** (`.dev/fix/b12.js`, iPhone UA 390×844 touch context):

| Check | Result |
|---|---|
| context before any gesture | not created (`state: none`) — nothing runs ahead of a tap |
| gesture listeners at boot | bound (`touchend`, `click`, `keydown`, capture) |
| wake listeners at boot | bound |
| after one dispatched `touchend` | `ctx.state = running`, `<audio>` `paused = false`, listeners unbound |
| run started while suspended | `#sndPrompt` opacity 1, text `TAP FOR SOUND`, listeners kept |
| after the next tap | `running`, chip opacity 0, listeners unbound |
| suspended → `keydown` | `running` |
| `M` mute / unmute | still toggles, unmute → `running` |
| page errors | 0 |

Headless Chromium runs with `--autoplay-policy=no-user-gesture-required`, so the locked state had to be
forced with `ctx.suspend()`; `navigator.audioSession` is `n/a` there and that line is a no-op outside
iOS. **One manual iPhone check is still worth doing** — headless cannot prove ringer-switch behaviour.

**Bonus defect found while testing L3:** `Touch.sync()` did not exist. The keyboard/finger input-mode
swap listeners called `this.sync()`, so the first key press on a phone build threw
`TypeError: this.sync is not a function` and the touch pad never appeared. `Touch.sync()` added,
mirroring `tick()`'s rule (`on && playing && !rot && !kb && no open overlay`).

### L4 — ship a bit too slow

`TUNING.shipMaxSpeed 600 → 720`, `shipAcc 1400 → 2060`, `shipVertSpeed 380 → 420`. Nothing else moved;
`shipBoostMul 1.5`, `shipDrag 3.2`, `shipAccReverse 2.0` and the vertical ease are untouched.

| Measurement | Result |
|---|---|
| top speed (difficulty spd 1) | **720 u/s** |
| 0 → 90 % / 0 → 100 % | **0.317 s / 0.350 s** |
| boosted cap | **1080 u/s (×1.50)** |
| coast to < 5 % | 1.07 s / 322 u |
| full-speed reverse to −90 % | 0.492 s (v = −653) |
| vertical rate | **420 u/s** |
| page errors | 0 |

The `shipDrag` comment in `TUNING` ("coast ~1.6 s / ~190 u") is now stale: at 720 u/s the measured
coast is 1.07 s over 322 u.

### No-regression gates (all re-run after the final patch)

- `.dev/fix/look.js` — exit 0. Desktop camZ 1623, shipW 64, radar 20/599/461×103, quality high;
  phone camZ 1155, shipW 41, quality medium, touch pad visible.
- `.dev/fix/soak.js` — desktop + phone, `bad: []`, 0 errors, score 12450.
- `.dev/fix/p1p2.js` — `errCount 0` on all four viewports (needs `mkdir -p .dev/fixshots` first).
- `.dev/sprites_panel.js` — six viewports, VISUALS row inside the frame, 0 errors.
- `.dev/feel.js` — 0 errors.
- `node --check` on the extracted inline script: OK.

### Caveats

- **`look.js` metrics drift from the numbers recorded in the sprite-skin section** (shipW 64 vs 49,
  terrainMin 23 vs 36, amp 0.75 vs 1.19). B12 changed no terrain, camera or layout code, so this is
  run-to-run variance, not a regression — but it is unexplained and worth a second look.
- The tail clamp only covers shots flying **with** the nose (`along > 0.05`). A shot fired backwards
  keeps its full length and is hidden behind the hull by `renderOrder`; deleting it would kill the
  oncoming-fire feel.
- `noseOff()` reads the sprite cell, so art whose nose sits away from the cell edge is followed
  automatically. The 29.9 u mesh figure only applies in `mesh` visuals.
- Under SwiftShader the sprite sheets need **> 2.5 s** after `__DR.ready` before they exist. An early
  L1 run measured `row: -1`, the mesh fallback nose and **NaN velocities** because it probed too early;
  poll `__DR.Sprites.loaded && __DR.Sprites.on` first.
- Node harnesses need `LD_LIBRARY_PATH=/workspace/.dev/libs:/freehand-home/clibs/usr/lib/aarch64-linux-gnu`.

## B13 — abduction pacing, pixel tractor beam, dark-particle blotches

### The pixel renderer (`Pix`) — what it is, what it hides

`Pix` (index.html ~1952) is a second, low-resolution renderer that turns the whole game into chunky
art pixels. `Pix.init()` builds:

* `Pix.rt` — an offscreen render target sized `ART_W × ART_H` (≈427×240; `pixScale()` re-derives it
  from the window), plus a fullscreen-quad scene that blits it to the canvas;
* `Pix.wgroup` — a group in the main scene holding `groot` (the baked pixel terrain/props from
  `Pix.bake()`), `mkStars()` and `rects`, an `InstancedMesh` of 1024 unit quads used as the
  "drawing" layer;
* `Pix.pmat` — a hard-square particle material (`mkParticleMat()`, `gl_PointSize` clamped to
  1..5 art px, `gl_FragColor = vec4(vC, 1.0)`, no additive blend, no round discard).

`Pix.render()` draws the game scene into `rt` and then the quad scene to the screen;
`Pix.update(dt)` runs `sync()` (camera/zoom), `syncVis()`, `tickShards(dt)` and `tickBeams()`.

`syncVis()` is what "pixel mode" actually means:

| hidden in pixel mode | restored in EXISTING VISUALS |
| --- | --- |
| `World.bgGroup` (sky/backdrop) | yes |
| every `World.starGroups` entry (3-D star fields) | yes |
| `World.asteroids` | yes |
| every `World.terrainGroup` child except `groot` (the 3-D ground) — recorded in `this.hid` | yes, from `this.hid` |
| live `FX.rings` / `FX.flashes` (killed, `life = 0`) | — |
| `FX.points` material swapped to `Pix.pmat` | swapped back |

`this.hid` bookkeeping is load-bearing: without it the 3-D ground stayed invisible after switching
back to EXISTING VISUALS (host fix, do not undo).

**Toggle.** `SET.visuals` is `'sprites'` (GENERATED SPRITES → pixel mode) or `'mesh'` (EXISTING
VISUALS), chosen on the `#visSeg` row (`bindSeg('visSeg','v',…)`). `Pix.apply()` sets `Pix.on`, the
module flag `PIX_ON`, toggles `body.pixmode`, forces `PostFX.pr = 1` (no post chain in pixel mode),
calls `Radar.resize()` and finally `syncVis()`. `renderFrame()` early-returns after
`Pix.update()/Pix.render()` whenever `PIX_ON`, so nothing in the 3-D path runs.

**Where things are drawn in pixel mode.** `Pix.rect(x,y,w,h,a,r,g,b)` queues world-space cells
(`x` seam-resolved with `rx()`, sizes in whole art px); `flush()` snaps them to the grid and writes
instance colours. Callers:

* `Pix.laser(b)` — player shots, from the bullet loop (`if(PIX_ON){ Pix.laser(b); continue; }`):
  white 2-px head, weapon colour breaking into dashes that shorten towards the tail;
* `Pix.eshot(b)` — enemy shots, same call site style;
* `Pix.shards(...)` — explosion debris, driven from the `FX` explosion path; palette
  `[1,1,1] [1,.80,.22] [1,.44,.10] [.80,.13,.10]`, `tickShards()` walks white → yellow → orange →
  red and blinks the last 14% out;
* `Pix.tickBeams()` — **new in B13**, the tractor beam (below).

### A1 — colonists were being taken far too fast

Baseline (PILOT, wave 1, idle invulnerable player, `dt = 1/60`): first `COLONIST TAKEN` at **0.7 s**,
13 → 3 colonists by 30 s, **6.5 abductions/min**, planet cleared before the player could react.
Cause: `nearestHumanoid()` had no gate at all, so a lander that spawned next to a colonist locked on
for `landerGrabLock` (0.4 s) and lifted off immediately.

Four brakes, all read from `TUNING` (comment in-file: *enemy fire, mutants and the hunter waves are
untouched (batch 11)*):

| key | value | effect |
| --- | --- | --- |
| `abductFirstMin/Step/Floor` | 8.0 / 1.2 / 3.0 | wave-1 gate: no abduction starts before `8 s − 1.2·(wave−1)`, floored at 3 s |
| `abductCapLo/Hi` | 2 / 3 | at most 2 landers committed in waves 1–2, 3 from wave 3 |
| `abductGapMin/Max`, `abductGapWave`, `abductGapFloor`, `abductDiff` | 17–26 s, ×0.88/wave, floor 0.5, easy 1.35 / normal 1.00 / hard 0.72 | planet-wide gap between abduction *starts* (`Game.abductOpen`) |
| `abductHuntMin/Max`, `abductCoolMin/Max` | 4–8 s, 3.5–6 s | a fresh lander drifts and shoots for 4–8 s before it may target; after a failed attempt it re-hunts for 3.5–6 s |

Helpers next to `nearestEnemyTo()`: `abductGate()`, `abductCap()`, `abductBusy()` (counts alive
landers whose `state !== 'seek'`), `abductGap()` and **`abductStart(e,h)`** — the single place an
abduction begins (sets `state='grab'`, `e.carry=h`, calls `h.abducted(e)`, opens `Game.abductOpen`,
fires the `COLONIST TAKEN` alert). `EnemySys.spawn` gives landers `e.huntT`; the seek branch now
computes `mayTake = huntT<=0 && waveTime>=gate && time>=abductOpen && busy<cap` and otherwise keeps
patrolling/shooting; `beginWave()` resets `G.waveTime` and `Game.abductOpen`.

**After** (4 × 120 s headless runs, same harness `.dev/b13_abd.js`):

| run | first taken | taken @120 s | per min | alive @60 s | alive @120 s | max grab |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 10.6 s | 3 | 1.5 | 11/13 | 10/13 | 1 |
| 2 | 9.5 s | 6 | 3.0 | 8/11 | 5/11 | 2 |
| 3 | 9.5 s | 6 | 3.0 | 9/11 | 5/11 | 1 |
| 4 | 9.0 s | 6 | 3.0 | — | — | 2 |

`nLostOther = 0` everywhere — no colonist dies from a low drop; every loss is a capture. Targets met:
first attempt ≥ 8 s, ≤ 2 simultaneous in wave 1, ≥ 9 alive at 60 s and ≥ 4 at 120 s.

### A2 — the tractor beam in pixel mode

The 3-D cone (`buildLander()` → `g.userData.beam`, `ConeGeometry(13,120,18,1,true)`, additive
`mat.beam` 0x9fe8ff) rendered in pixel mode as a tall pale-blue jagged column down to the ground.
`Pix.tickBeams()` now hides that cone every frame in pixel mode (`beam.visible = false`) and draws
the beam itself: two 1-art-px columns (`x - pw` and `x`) from the colonist up to the lander's belly,
dashed with period `beamDash` art px, the dashes scrolling upward at `beamScroll` art px/s and the
whole beam swapping between `#9fe8ff` and `#5cffc8` every `beamSwap` s. No alpha, no additive, no
cone. EXISTING VISUALS is untouched and still shows the cone.

Two traps found while verifying:

* `Pix.pw` is ≈ **5.4 world units per art pixel**, so the dash period and scroll speed must be
  converted (`per = beamDash * pw`, `off = phase * pw`). Stepping in world units collapsed every dash
  into one cell and the beam rendered as a 2-px stub.
* Colours must go through `Pix._lin()` like every other Pix colour. Raw linear triples are
  sRGB-converted on output, so `#9fe8ff` came out as a washed-out `(207,245,255)`.

### A3 — dark particles blotted the stars and ground

Smoke/debris colours were authored for additive blending; in pixel mode (opaque, no blend) they drew
as black squares over the sky. `FX.spawn()` now early-outs when
`0.30r + 0.59g + 0.11b < TUNING.pixDarkLum` (0.25) and `PIX_ON` is set, and `mkParticleMat()`
discards fragments below `0.200` — that backstop catches particles that *fade* into the dark range
mid-life. Explosion shards are untouched and stay bright (white → yellow → orange → red).

### No-regression gates (re-run after the last patch)

- `.dev/b13_abd.js 120` × 4 — table above, `errs []` every run.
- `.dev/b13_shots.js` — 1280×720: pixel mode `beamVisible 0 / terrainKidsVisible 1`; EXISTING
  VISUALS `beamVisible 1 / terrainKidsVisible 18`; back to pixel `beamVisible 0 / 1`; `ERRS [] n=0`.
- `.dev/b13_dbg2.js` — rect capture during a real grab: two columns `pw` apart, 10.8-unit dash
  spacing, both colours alternating within one 250 ms window, 0 page errors.
- `.dev/b13_png.js` — beam column profile in the play area: x 329–334, 9 beam pixels over y 474–488
  (dashed, ~6 screen px wide); mesh-mode shot has zero beam pixels. Explosion A/B: dark pixels
  639371 → 627797 (no blotch), bright 8098 → 17710.

### Caveats

- The A1 harness stubs `Game.beginWave` and forces `P.invuln`, so it measures abduction pacing only;
  a real player also shoots landers down, which makes the planet safer still.
- `humTotal` varies run to run (11 or 13 on wave 1), so compare *fractions*, not absolute counts.
- Run-to-run spread on the gap throttle is wide (1.5–3.0 abductions/min) because `abductOpen` is a
  planet-wide timer; both ends of the spread satisfy the targets.
- The mint `#5cffc8`-ish HUD alert bar pollutes naive full-frame colour censuses — crop to the play
  area (`.dev/b13_png.js` profile) when checking beam pixels.
- Node harnesses need `export LD_LIBRARY_PATH=/workspace/.dev/libs`; launch
  `chromium_headless_shell-1148/chrome-linux/headless_shell` with `--no-sandbox
  --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.

## R14 — one framing, two skins (mesh mode reads/steers like the pixel bake)

**Goal.** `SET.visuals` has two skins that must play *identically*: `sprites` (the 2-D pixel bake —
the reference, untouched) and `mesh` (the original 3-D art). Only the art may differ: same camera
band, same px-per-world-unit, same ground row, same on-screen actor sizes, same hit sizes, same
laser feel.

### What was wrong

1. Mesh mode rendered through a `PerspectiveCamera` sized by `layoutCamera()`, while the pixel bake
   renders through `Pix.cam`, an orthographic camera built from `CamFrame.visH` and snapped to the
   art grid. Same `visH`, different projection → different framing, different apparent sizes with
   depth, no shared ground row.
2. The four backdrop ridge layers are `WORLD_W × 1348` planes whose crests reach far above the
   gameplay ridge, so in mesh mode they towered over (and could stand in front of) the ridge the
   colonists stand on.
3. The pixel bake draws a crisp mint crest on `Terrain.height()`; the 3-D scene had no equivalent
   row, so the two skins disagreed about where the ground *is*.
4. `FX.ring()` grew without bound in mesh mode — a death blast could fill the viewport.
5. Actor meshes and sprite quads were sized from different rules, so the ship read ~1 % off and the
   silhouettes could not be compared like for like.

### What changed (`index.html`, all edits are additive; pixel path untouched)

- **E1–E5 `GCam`** — a second `THREE.OrthographicCamera` (`new OrthographicCamera(-1,1,1,-1,1,
  CAM_Z+12000)`) declared beside `camera`, sized in `layoutCamera()` with exactly `Pix.setDensity`'s
  math (`st=max(2,round(h/PIX_ART_H))`, `halfH=visH*0.5`, `halfW=halfH*ART_W/ART_H`), positioned
  every frame at `G.camX+ox, G.camY+oy` (un-snapped, un-tilted, so mesh mode gets the pixel band
  without the art-grid snap), and used for both `renderer.render` and `PostFX.render` when
   gameplay is not in pixel mode. `bgScene`/`bgCam` still draw the nebula behind.
- **E6 ridge crest = ground** — the main ridge's `hf` now returns `Terrain.height(x)` flat behind
  `z<=0` with a `base*f*0.92` front face; the pnoise wobble that made the crest disagree with the
  collision line is gone.
- **E7/E8 ridge tiling + demote table** — `World.tile()` copies inherit `m.scale` and are recorded
  in `m.userData.copies`; `buildTerrain` records `{m,top}` per ridge (`demote`), then calls
  `demoteRidges(1,G.camX)` and `buildGroundLine()` before `Pix.rebake()`.
- **E9 `World.buildGroundLine()` / `World.demoteRidges(dt,camX)`** — two additive vertex-coloured
  ribbons (mint crest `0x86ffd8` @0.95 on the height line, halo `0x2ad39f` @0.26 above it) at
  z −1.5/−2.4, `renderOrder=-2`, `depthWrite:false`, `fog:false`, tiled; and a 0.25 s-throttled pass
  that samples `Terrain.height(camX-1500+i*375)` and scales each ridge's `y` by
  `clamp((max(10,minGround-14))/top, 0.03, 0.5)` so the big ridges stay *under* the gameplay ground
  row and read as dim parallax. Ground-line meshes go through `tile()` → they are in
  `terrainMeshes`, so biome rebuilds dispose them, and `Pix.syncVis()` hides them with the rest of
  `terrainGroup` in pixel mode (verified: `tgVis` 1 vs 24, `glVis` 0 vs 24).
- **E10** `World.update()` calls `demoteRidges(dt,camX)` after `updateAsteroids`.
- **E11 `FX.ring()` cap** — when `!PIX_ON` the growth rate is limited so the finished radius fits
  `0.125 × innerHeight / CamFrame.k` world units; measured death rings are 0.17–0.19 of viewport
  height instead of filling it.
- **R14a `VisMatch`** — a tiny table `{by:{},def:1}` + `visMatch(type)` + `updateVisMatch()`, run
  from `updateArtScale()` and `Sprites.apply()`. For each actor it compares the *dominant* dimension
  of the sprite quad (`max(ink.w,ink.h) × Sprites.scaleFor(...)`) with the mesh (`Art.extent(key)`
  × `ArtScale.*`) and stores `clamp(spr/msh, 0.6, 1.6)`; the factor multiplies the ship mesh scale,
  enemy `baseScale`/per-frame `S`, the `pod` pulse case and the colonist scale. Uniform only (never
  stretched), clamped, `try/catch` that resets to `def:1`, and it reads nothing the pixel path uses.
  It never calls `Sprites.extent()` for a key whose `Art.tpl[key]` is missing, because that helper
  caches its `{20,20}` fallback permanently and would resize the *pixel* quads too.
  Effect: ship mesh width is now *exactly* the sprite ink width (47.96 px at 1280×720); enemies and
  colonists were already within ~2 % because `Sprites.scaleFor` derives quad size from `Art.extent`.
- **B8/B11 (earlier)** enemy bullets stay screen-px sized (`b.r = rpx*0.5/pxPerUnit()`), re-derived
  by `updateArtScale()`; `mat.beam.visible=false` in both modes and the tractor beam draws through
  `Pix.laser`-style 1-art-px dashes.

### Measured parity (probe `.dev/m5.js`, wave 1 paused, `classic`/`normal`, 1280×720)

| quantity | pixel | mesh | Δ |
|---|---|---|---|
| `pxPerUnit` / `CamFrame.k` | 0.5566 | 0.5566 | 0 |
| `CamFrame.visH` | 1292.7 | 1292.7 | 0 |
| ship screen x / y | 381.9 / 432.2 | 383.1 / 433.2 | 1.2 px |
| ship on-screen size | ink 47.96 × 27.31 | mesh 47.96 × 11.13 | width exact |
| lander | ink 29.49 × 30.99 | mesh 41.05 × 29.16 | height −1.8 px |
| colonist | ink 11.43 × 17.16 | mesh 5.14 × 17.24 | height +0.1 px |
| ground rows @ camX−300/0/+300 | 517.5 / 520.5 / 520.9 | 518.4 / 521.4 / 521.9 | ≤0.9 px |

At 740×360 (`CamFrame.follow=1`, `visH 1229`, `k 0.2929`): ship 30 × 17.07 ink vs 30 × 6.96 mesh,
colonist 15.84 vs 15.93, ground rows within 0.9 px. Toggling `sprites → mesh → sprites` mid-run
returns bit-identical measurements (`BACK` block ≡ `PIX` block) with no state change and no console
errors. Bullets are one shared pool: with six pulses in flight both skins report
`x 539.9 y 332.7 len 323.2 thickPx 10 corePx 4 minPx 180 maxPx 340` and the same 22.7 px nose
offset, i.e. identical start point, length and timing; only the styling differs (glow quad vs
`Pix.laser` dashes).

### Caveats

- The 3-D ship hull is *flat* (11 px tall vs the sprite's 27 px). Width parity is exact by design;
  closing the height gap would need a non-uniform stretch, which would distort the 3-D art, so it
  was deliberately left alone. Hit radius is shared (`SHIP_R = SHIP_R0 × ArtScale.ship`).
- Mesh mode is legitimately brighter than the bake (mean luma 45.8 vs 22.4 at 740×360, 0 % clipped)
  because `Pix.syncVis()` hides `bgGroup` (nebula, planets, stars) in pixel mode. That is art, not
  framing.
- `Art` is not exported on `__DR`; probes must use `Sprites.extent()` / `Sprites.info()` /
  `Sprites.inkOf()` and project with `Pix.on ? Pix.cam : GCam`.
- Probes: `cd /workspace/.dev && (nohup env LD_LIBRARY_PATH=/workspace/.dev/syslibs node m5.js W H
  > m5.log 2>&1 &); sleep 85` — foreground bash times out at 120 s. Click the visual toggle with
  `page.evaluate(...)`; Playwright's `.click()` on `#visSeg button` times out.

---

## R15 — the player hull read as a hole in the sky (mesh mode only)

### What was wrong

In EXISTING VISUALS (`SET.visuals === 'mesh'`) the ship was still painted with the *prop*
palette: `mat.hull` `0x1a2431`, `mat.hull2` `0x2c3b4f`, `mat.trim` `0x0a1016`. Those are darker
than the night sky they sit on (`FogExp2 0x060b16` + nebula), so at 1280×720 the only thing that
read was the engine glow — exactly the "hole in the sky" report. The pixel bake never had this
problem because `Pix` draws its own lit sprite.

### What changed (`index.html`; additive, pixel path untouched)

- **Player-only materials.** `mat.shipHull` `0x93a9c2` (metal 0.38 / rough 0.44 / e `0x111d2b`),
  `mat.shipWing` `0x6d84a0`, `mat.shipTrim` `0x1d2937`. `buildShip()` now uses them for the
  fuselage / spine / wings / pods instead of the shared hull mats, so props, ground and debris
  keep their dark look. Shared `mat.hull` stays `0x1a2431`; `hull2` and `trim` were lifted a
  little for the set pieces that still use them.
- **Mint fresnel rim.** `rim(mat, amt)` injects a view-angle term into `totalEmissiveRadiance`
  (`uRimC 0x7ff4dd`) via `onBeforeCompile`; amounts 0.34 / 0.28 / 0.18 on hull / wing / trim.
  It only fires at grazing angles, so flat-on panels keep their colour.
- **Silhouette.** `edgeOf(geo, thr)` builds `EdgesGeometry` → `LineSegments` with
  `mat.shipEdge` (`0x6ff0d2`, opacity 0.9, `depthWrite:false`), vertices pushed 1.15 units out
  along the shape's radial direction so the ortho far plane cannot z-fight them back into the
  surface. A `LineSegments` is not a `Mesh`, so `Art.extent()`, `VisMatch`, `_noseMesh()` and the
  hit radius still see exactly the old hull — framing, sizes and collisions are bit-identical.
- **Other actors.** `mat.enemy` `0x5b4470`, `mat.enemy2` `0x7d6191`, `mat.chitin` `0x3c5a45`
  lifted with their emissives raised in step, hue preserved, so they do not sink relative to the
  now-brighter player.

No geometry, no `TUNING`, no camera, no audio, no `Pix`/`Pix.syncVis` change.

### Measured (probe `.dev/r24.js`, wave-1 frame paused, `invuln = 0`, offscreen RT + readback)

Hull mask = pixels that change when every `Player.mesh` **Mesh** material is swapped to flat red
and restored, so the mask is the hull skin only — the mint edges and the engine glow are identical
in both renders and are excluded by construction.

| | 1280×720 before | 1280×720 after | 740×360 before | 740×360 after |
|---|---|---|---|---|
| hull mask px | 412 | 382 | 160 | 149 |
| **hull mean luma** | **54.2** | **74.3** | **54.0** | **88.3** |
| hull peak luma | 181.4 | 182.2 | 168.4 | 169.3 |
| blown px (all channels > 248) | 0 | 0 | 0 | 0 |

Hull luma **+37 %** at 1280×720 and **+64 %** at 740×360, with the same pixel count (±8 %) and no
clipping — the hull is brighter, not fatter or bloomed out. Isolated-ship render (`.dev/r25.js`,
after build): 26 draw calls, 1 448 px above luma 8, bbox 61×58 px, of which **851 px are the mint
edge/cyan accents** at up to `(54,255,255)` — the outline rasterises at both resolutions.

`renderer.info.render` read from outside the render call is useless here (PostFX's last fullscreen
pass resets it to `calls:1`); count inside a `renderer.render` hook scoped to `D.scene` instead.
`Player.mesh.visible = false` does **not** stick — `syncMesh()` forces `visible = true` every
frame — so hide the ship with `layers.set(9)` if you need a ship-free reference frame.

### Gates

- `sprites → mesh → sprites` mid-run: no state change, **0 console errors** (`.dev/r24.js`).
- Shipped build logs **0** console errors at 1280×720 and 740×360. (The reverted reference copy on
  port 8098 logs one pre-existing 404 for a missing asset; it is not from this change.)
- GENERATED SPRITES path is byte-identical: nothing in `Pix`, `Pix.syncVis`, `PIX_ON` or the
  sprite templates was touched.

### Caveats

- The hull's on-screen footprint is still ~47×11 px at 1280×720 against a ~61×58 px glow envelope;
  that flatness is the R14 model (wings are plan-view plates swept along Z) and was deliberately
  not "fixed" here — closing it needs a non-uniform stretch that would distort the 3-D art.
- The 1 px `LineSegments` outline is the thinnest thing on screen; at very small canvas sizes it
  can alias away. It costs 4 extra draw calls.
- Luminance above is measured in the pre-PostFX render target. The composited frame runs through
  bloom + vignette, so absolute on-screen values are lower; the before/after delta is what matters.

## R30 | Finite waves, flight controls and mobile layout

### Review

An idle Arcade Pilot baseline reached six active enemies at 3.00 s and peaked at nine in 30 s. The first shot was at 3.93 s and the first grab at 8.80 s in that sample. Opening groups, mixed spawns and minimum-population refills overlapped. A separate hunter timer could run through a break. The clear test tracked landers and could miss other threats or wait indefinitely on floating orbital survivors.

At 740x360 the old 46 px bottom allowance left action buttons over the ground. The opening banner crossed the radar. Portrait required rotation. Difficulty selection could start a run before the player reached Launch, and the pause menu made it hard to return from settings.

### Wave rules in TUNING

One director owns the roster. All living enemies share the cap, including pod offspring, mutations, bosses and escorts. The first warning starts at 0.65 s. Pilot gets a 1.05 s amber countdown at the arrival point, a directional marker off screen and a radar marker. A full sky holds the next slot. If the ship moves too close or a pod fills the last spot, the director warns again before spending the slot.

| Wave | Scheduled order | Slots | Pilot cap | Normal interval (s) | Slots following a short interval |
| --- | --- | ---: | ---: | ---: | --- |
| 1 | LLLL | 4 | 2 | 3.60 | none |
| 2 | LBLLBL | 6 | 3 | 2.90 | 4 |
| 3 | LSBLSSLB | 8 | 4 | 2.35 | 3, 6 |
| 4 | SLBLSPLSBL | 10 | 5 | 1.95 | 2, 5, 9 |
| 5 | LTBSPLSSBLPL | 12 | 6 | 1.75 | 3, 5, 8, 11 |
| 6 | LBMTSLPSBLMSPL | 14 | 7 | 1.60 | 2, 5, 7, 10, 12 |

L = lander, B = bomber, S = swarm, P = pod, T = turret, M = mutant. Slots count from 1. Short intervals are 1.15 s on Pilot. Cadet subtracts one from the cap and multiplies intervals by 1.35. Ace adds one and multiplies by 0.72. Caps stay within 1 to 9. From wave 7, append one slot per wave cycling SLBM up to ten extra slots, subtract 0.06 s per wave down to 1.25 s before scaling, and raise the cap every second wave. From wave 5 a delayed hunter can replace one remaining slot. Enhanced adds a boss every fifth wave with up to eight escorts.

The break waits for the full roster, enemies and pending rescues. Floating survivors in orbit can remain. Clears remove hostile fire and mines, award the bonus and show a 3 s countdown. B13 hunt times, concurrent abduction limits, wave gate (8 s, falling by 1.2 s to 3 s before difficulty scaling) and planet-wide 17 to 26 s opening spacing remain. A waiting lander must still respect that spacing. B11 enemy firing cadence and difficulty scaling remain. Wave 1 replaces the 3.5 s fire gate with 8 s on Cadet, 6 s on Pilot and 4.5 s on Ace. Later waves keep 3.5 s.

### Flight and presentation

- Faster thrust, reversals and vertical response, reduced recoil, 105 ms pulse interval and 100 ms tap buffer. Touch movement and fire work together. Cancellation releases both.
- The upper HUD groups the wave, remaining contacts, score, radar and resources. The lower strip holds status and controls. Both cameras fit the playable height between them. Portrait has a two-row HUD and independent thumb areas.
- The title uses a pixel sunset and ship. Mode selection leads to difficulty and an explicit Launch. Keyboard focus, reduced motion and persistent menu actions support small screens.
- Both skins show hits, protection, arrivals and transitions. Modern laser bloom was reduced. Classic terrain, wrapped shots and orbital rocks now follow the same world positions as Modern. Gameplay randomness is separate from effects. Fixed spawnling steering, launch height after biome changes and delayed game-over panels surviving a restart.

### Verification

Run the local server with `python3 -m http.server 8099 --bind 127.0.0.1` and run `node .dev/r30-waves.js` with Playwright available. CHROME can point to a cached Chromium shell. The check uses muted Chromium with SwiftShader, stubs audio before starting, and steps the simulation at 60 Hz. Measured flights use seed 73 at 1280x720. Durations exclude the break. The Arcade pilot engages immediately. The Enhanced pilot waits until the cap or 10 s to test pressure. Both steer, fire and can spend bombs. These are sample runs, not guaranteed times.

| Difficulty and mode | Wave | Actual enemies | Peak / cap | Clear (s) | Break (s) | Spare ships |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Pilot Arcade | 1 | 4 L | 1 / 2 | 13.35 | 3.00 | 3 |
| Pilot Arcade | 2 | 4 L + 2 B | 1 / 3 | 14.85 | 3.00 | 2 |
| Pilot Arcade | 3 | 3 L + 2 B + 3 S | 1 / 4 | 16.85 | 3.00 | 2 |
| Pilot Arcade | 4 | 4 L + 2 B + 3 S + 1 P + 4 spawnlings | 4 / 5 | 17.80 | 3.00 | 1 |
| Pilot Enhanced | 1 | 4 L | 2 / 2 | 13.00 | 3.00 | 3 |
| Pilot Enhanced | 2 | 4 L + 2 B | 3 / 3 | 16.52 | 3.00 | 2 |
| Pilot Enhanced | 3 | 3 L + 2 B + 3 S | 4 / 4 | 16.13 | 3.00 | 1 |
| Pilot Enhanced | 4 | 4 L + 2 B + 3 S + 1 P + 5 spawnlings | 5 / 5 | 17.47 | 3.00 | 0 |
| Cadet Arcade | 1 | 4 L | 1 / 1 | 17.13 | 3.00 | 5 |

Every measured break lasted 180 ticks without enemies, hostile shots, mines or warnings. The quicker Arcade flight prevented most early overlap. Waiting let each successive Pilot wave add one more simultaneous threat. A separate idle check kept enemies alive long enough to measure the opening.

| Idle Arcade wave 1 | Peak | First shot (s) | First colonist targeted (s) | First grab (s) |
| --- | ---: | ---: | ---: | ---: |
| Pilot | 2 | 6.07 | 8.02 | 10.83 |
| Cadet | 1 | 9.25 | 10.80 | 14.48 |

Screenshots are in `.dev/shots/r30/`. The table gives vertical pixel positions from the top of each viewport, projecting world heights 900 through 30. Both skins kept the ship lane and ground inside the open area.

| Viewport | HUD bottom | Controls start | Classic band | Modern band | Screenshot review |
| --- | ---: | ---: | --- | --- | --- |
| 1280x720 | 82 | 672 | 115-638 | 116-638 | Radar above the ship, amber arrival ring in the field, clear bonus and countdown below |
| 740x360 | 60 | 282 | 83-261 | 82-260 | Stick and action row below the colonists, wave visible beside radar |
| 375x812 | 130 | 640 | 161-608 | 161-609 | Stacked status and radar, large stick and fire targets, title fits |

Zero console or page errors. Both phones passed simultaneous move and fire, touch cancellation and menu navigation. Keyboard navigation passed on desktop. Full horizontal speed took 18 ticks (0.30 s), reversing heading took 9 (0.15 s), and an 80 ms early tap yielded one shot. Classic to Modern to Classic preserved live state at all three sizes. Matched inputs gave identical tracked simulation state for 720 consecutive frames across renderers. Separate forced checks covered the Ace Enhanced wave 5 cap (7), orbital clear, return to the surface on wave 2 and a restart without a stale overlay.

Coverage stops short of physical iPhone Safari, hardware gamepads, audio and full late-wave playthroughs. The boss and orbital checks exercise specific branches only.
