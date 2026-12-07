Polish SKYWARDEN (/workspace/index.html) after the 2D pixel-art batch. Keep this batch SMALL: your context
window is limited (the last batch ran out of it), so read only the code you need (grep first, then sed -n ranges),
keep headless checks short and their output tiny (print a few numbers, not long dumps or ASCII art).

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Keep: rx()/dxw() wrap rule, VISUALS toggle (GENERATED SPRITES = 2D pixel mode via `Pix`/`PIX_ON`,
  EXISTING VISUALS = 3D look), touch controls, enemy AI, audio. New numbers go into the TUNING object.
- The host already fixed: onResize crash in pixel mode (FX uScale) and the 3D ground staying hidden in EXISTING
  VISUALS (Pix.syncVis). Do not undo those.
- Step the sim manually for measurements: set `G.state='playing'` and call `__DR.step(1/60)` in a loop.
- At the end append ONE short section to /workspace/DEVELOPMENT_STATE.md covering batch 13 (pixel renderer `Pix`:
  what it hides, how the toggle works, where laser/eshot/shards are drawn) and this batch. Then print a summary.

## A1 - Colonists are abducted far too fast (main issue)
Measured (PILOT, wave 1, player invulnerable and idle, sim stepped at 1/60):
t=0 s 13 colonists, t=5 s 12 with 4 landers in grab/ascend at once, t=10 s 7, t=30 s 1. In a real run the
"COLONIST TAKEN" alert shows about 1 s after the wave starts. The owner calls it unplayable: the planet is lost
before the player can do anything. Classic pacing is much slower: landers drift and hunt for a while first.
Find why (spawn right above colonists? lock-on too short? no cap on simultaneous abductions? colonists dying when
dropped from low height? count those deaths separately), then tune it in TUNING:
- First abduction attempt no earlier than ~8 s into wave 1 (scale shorter for later waves / ACE).
- At most 2 landers abducting at once in wave 1 (3 from wave 3).
- A lander hunts ~4-8 s (random) before it may target a colonist; after a failed or finished abduction it waits.
- Target with an idle invulnerable player on PILOT: >= 9 of 13 colonists alive at 60 s, >= 4 at 120 s.
- Keep the pressure from enemy fire and mutants (batch 11): enemies still attack the player as before.
Report the colonists-alive table at 0/15/30/60/90/120 s before and after, and abductions started per minute.

## A2 - Tractor beam looks wrong in pixel mode
In pixel mode a grabbing lander shows the old 3D additive cone (`mat.beam`, ConeGeometry under the lander):
it renders as a tall pale blue jagged column down to the ground. In pixel mode hide that cone and draw a pixel
beam instead with the existing Pix drawing (same approach as Pix.laser): two 1-art-pixel vertical lines from
the lander down to the colonist, dashed, the dashes scrolling upward, alternating two colours (e.g. #9fe8ff and
#5cffc8) every ~0.1 s. No alpha, no additive. EXISTING VISUALS keeps the cone.

## A3 - Dark smoke squares in pixel mode
Some particles (smoke/debris with dark colours, made for additive blending) now render as black or dark grey
squares that form dark blotches over the stars and the ground (seen after explosions and near the player).
In pixel mode skip particles whose colour is very dark (e.g. luminance < 0.25) or remap them to the explosion
palette; keep the explosion shards bright (white -> yellow -> orange -> red).

## Checks (short)
- A1 table before/after.
- Screenshot at 1280x720 pixel mode with a lander grabbing: describe the beam (no cone visible).
- Screenshot after an explosion: no dark blotches.
- Toggle EXISTING VISUALS and back mid-run: cone beam and 3D ground in 3D mode, zero errors.
