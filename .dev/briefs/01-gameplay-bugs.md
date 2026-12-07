You are fixing bugs in /workspace/index.html (single-file Three.js game). These were found by playing
the game in a real desktop browser on a Mac (real GPU, 60 fps), so they are real, not harness artifacts.
Read /workspace/DEVELOPMENT_STATE.md first for context, then fix each bug below at its root cause.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Make targeted edits to index.html; do not rewrite or reformat unrelated code.
- Verification: a single boot check is enough (serve /workspace, load the page in the existing
  Playwright harness, confirm zero page errors). Do not run long soak/autopilot tests: the
  host re-tests everything in a real browser.
- When done, append the fixes to the bug table in DEVELOPMENT_STATE.md (IDs D13+) and end with
  a short summary: one line per bug ID saying what you changed (function name + what).

## B1 - Ship drifts on its own at game start (stuck keys) - CRITICAL
Repro: load page, wait on title (attract demo runs), click CLASSIC ARCADE.
Observed: `__DR.Input.keys` contains `up:true` (sometimes `right:true` too) with no key held, so the
ship flies to the ceiling (Player.y pinned at 892 = PLAY_H-8) and pressing Down only cancels it.
Cause: the attract AI writes directly into `Input.keys`; `Game.start()` sets `AI.on=false` but
never clears the keys it left pressed.
Fix: clear input state when a real game starts (and whenever AI hands control back), e.g.
`Input.clear()` right after `AI.on=false`. Check every place AI.on is turned off.

## B2 - Terrain is completely flat
Observed: `Terrain.height(x)` returns 30 for every x, so there are no mountains.
Cause: `hash1(n)` uses `n*(n*n*15731+789221)` in float math. For inputs like `seed*7919` the
product exceeds 2^53, precision is lost and `n &= 0x7fffffff` yields 0, so `pnoise` returns 0.
Fix: make hash1 integer-safe with `Math.imul` (e.g. `n=(n<<13)^n; n=(Math.imul(n,(Math.imul(Math.imul(n,n),15731)+789221)|0)+1376312589)|0; return (n&0x7fffffff)/0x7fffffff;`).
Check with node that hash1 gives varied values in 0..1 for inputs 0..10^7 and that
`Terrain.height` varies across x. Also check `hash2` for the same overflow problem.

## B3 - Difficulty selection is skipped
Repro: click CLASSIC ARCADE or ENHANCED on the title screen.
Observed: the game starts immediately with `G.diff='normal'`. The DOM already contains a mode
detail panel with CADET / PILOT / ACE buttons, but it is never shown.
Fix: choosing a mode must open that panel; choosing a difficulty starts the game with it.
Keyboard (arrows + Enter, Escape = back) and mouse must both work.

## B4 - Alerts stack duplicates
Observed: the centre alert list shows the same text several times at once, e.g.
"HUMANOID ABDUCTION" x3. Fix in `UI.alert`: if an alert with the same text is already visible,
refresh its timer (optionally show a "x3" count) instead of adding another row. Cap the list to 3.

## B5 - HUMANOIDS HUD counter is wrong
Observed: HUD shows "HUMANOIDS 8" while `__DR.stats().hums` is 11-12 at wave start.
Fix: the HUD value must equal the number of humanoids still alive (not lost/converted), updated
whenever one is abducted, lost, rescued or a wave starts.

## B6 - Playfield is hidden behind the HUD
Observed at 1024x768: the ground line (y~30) is at the very bottom edge of the screen, covered by
the radar panel (bottom-left, ~350x140 px) and the HUMANOIDS block; the ship at its max altitude
(y=892) sits under the top "WAVE 01" bar. Humanoids and ground enemies are basically invisible.
Fix: frame the camera (see `updateCamera`, `CAM_Z`, `FOV`, `PLAY_H`) so that the whole band from
ground to PLAY_H is visible between the top HUD bar and the bottom HUD (radar). Shrinking the radar
height and/or moving it to bottom-centre is acceptable. Must hold at 1280x720 and 1024x768.
