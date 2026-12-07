Fix these issues in /workspace/index.html (SKYWARDEN). Found by playing at 60 fps in a real browser on desktop
(1298x907) and in phone landscape emulation (740x360, touch). Read /workspace/DEVELOPMENT_STATE.md first.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Targeted edits; keep D19 rx()/dxw() wrap rule and the D22 3-copy terrain tiling.
- Desktop gameplay feel must not get worse. Short headless checks only. Append to DEVELOPMENT_STATE.md.
- End with a short summary: functions changed + measurements, and describe a screenshot at 1280x720 and at 740x360.

## R1 - Background mountains render as floating black ribbons
The mid ridge (z=-780) and far ridge (z=-1900) built by `World.makeRidge` show only a thin dark crest band
with nothing below it: you see the sky/nebula between the crest and the ground, so they look like torn black
strips hanging in the sky (clearly visible at 1280x720 and 740x360). They must read as solid mountain
silhouettes standing on the horizon: add a front skirt (vertical face from each crest vertex down to well below
the ground line, e.g. y=-600) to every ridge, shaded with the layer colour + fog/atmospheric gradient (lighter
toward the base for depth), and make the layers progressively lighter/bluer with distance so they separate
from each other. Keep sharing geometry/material across the 3 tile copies.

## R2 - Sky visible BELOW the ground line on wide/short screens
At 740x360 the main ground crest sits mid-screen (y~190-240 px) and the area below it shows sky/nebula, so the
whole planet surface looks like a floating strip. Nothing but ground may be visible below the main crest line,
at any aspect ratio: extend the main ground with a front skirt / ground fill down to far below the camera's
lowest visible point (or add a large ground-coloured fill plane under it), matching the ground colours.

## R3 - Phone landscape framing: ship and enemies too small
`layoutCamera()` fits the whole ground..PLAY_H band into the free height. On a 360 px tall screen that makes
the ship ~12 px wide. For viewports whose free height is < 480 px (phones in landscape), frame only ~55-60% of
the altitude band and follow the ship vertically (smooth damped follow, clamped so the camera never shows
below the ground fill or far above PLAY_H). Target at 740x360: ship >= 30 px wide, enemies >= 22 px.
The radar still shows the full band so the player is never blind. Desktop (free height >= 480) keeps
showing the full band as now.

## R4 - Phone HUD placement
At 740x360 the radar (bottom-left, ~300x60) sits on the joystick zone and hides the ground. On touch layouts
move/resize the radar and the COLONISTS counter so they do not overlap the joystick zone (left ~45%) or the
FIRE/BOMB/HYPER buttons, e.g. a compact radar at top-centre under the wave label (max ~38vw x 46px) and the
colonist count beside the score. Desktop layout unchanged.

## R5 - Difficulty screen: unclear how to start
After choosing a mode the panel shows both mode cards plus CADET / PILOT / ACE; PILOT is highlighted, so it
looks like a selected option, but tapping a difficulty is what starts the game. Make it explicit: title the row
"CHOOSE DIFFICULTY TO LAUNCH" (or add a big LAUNCH button that starts with the highlighted difficulty), and on
small screens make the difficulty row visible without scrolling (collapse the long mode descriptions).
