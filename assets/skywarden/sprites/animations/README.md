# SKYWARDEN animated sprites

Fourteen original pixel-art designs cover the non-text roles in the Defender reference sheet. The set contains 112 drawn frames and 40 mirrored frames. [Defender archive sprite index](https://seanriddle.com/defendersprites.txt)

[Play the animation preview](preview.gif) · [Read the sprite manifest and generation prompts](manifest.json)

| Sprite | Animation | Frame size | Frames per second |
| --- | --- | --- | --- |
| Player ship | Flight bank and engine pulse | 72 × 40 | 16 |
| Humanoid | Walk cycle | 32 × 48 | 14 |
| Lander | Hover and claw reach | 48 × 48 | 12 |
| Mutant | Tendril swim cycle | 48 × 48 | 14 |
| Bomber | Rotating mine drum | 56 × 48 | 12 |
| Pod | Shell opens, pulses, and closes | 48 × 48 | 12 |
| Swarmer | Fin flutter | 36 × 32 | 16 |
| Baiter | Fins sweep back during dash charge | 56 × 32 | 16 |
| Extra-life icon | Canopy glint | 28 × 20 | 12 |
| Smart bomb | Reactor charge moves clockwise | 28 × 28 | 12 |
| Mine | Arming light pulses | 28 × 28 | 14 |
| Violet orb | Energy arcs orbit the core | 32 × 32 | 16 |
| Pod burst | Shell rupture and sparks | 48 × 48 | 22 |
| Swarmer burst | Impact flash and sparks | 40 × 40 | 24 |

Each transparent PNG uses eight fixed-size cells per row, ordered left to right with no gaps. The player ship, humanoid, bomber, swarmer, and baiter have a right-facing row followed by a mirrored left-facing row. The other sheets have one row. The humanoid origin sits at its foot baseline. Other origins sit at the center of the cell.

Loop the movement cycles and HUD effects. Play the pod and swarmer bursts once, then hide the effect. Use nearest-neighbor filtering to preserve pixel edges at larger sizes.

The archive labels one sprite as an unidentified purple circle. Its SKYWARDEN design is the violet orb.
