Part 2 of the optional pixel-art sprite skin in /workspace/index.html (SKYWARDEN). Part 1 already added the
sprite system (manifest loader, per-entity animated sprites, fallback to the existing mesh) and the SETTINGS
"VISUALS" toggle (GENERATED SPRITES / EXISTING VISUALS). Read the newest section of
/workspace/DEVELOPMENT_STATE.md first and reuse that system; do not build a second one.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Use ONLY /workspace/assets/skywarden/sprites/animations/. Never reference /workspace/assets/defender-1981/.
- Keep gameplay, collisions, scoring, audio and FX timing unchanged; the existing explosion FX still play.
- Everything here must also obey the VISUALS toggle (EXISTING VISUALS = exactly today's look) and fall back to the
  current visual if its PNG fails to load.
- Short headless checks only. Append to DEVELOPMENT_STATE.md. End with a summary: changed files + checks run.

## Assignments
9.  life-icon.png -> HUD remaining lives (`#livesRow`). Active indicators loop the glint animation; lost lives
    keep today's dim treatment. (HUD is DOM: use a div with the sheet as background-image, `image-rendering:
    pixelated`, background-position stepped per frame by a small timer, scaled by an integer factor.)
10. smart-bomb.png -> HUD smart-bomb charges (same DOM approach, keep current count and spent-charge styling)
    AND the smart-bomb pickup in the world (`Pickups`, `kind === 1`) as a world sprite.
11. mine.png -> mines (`Mines`). Drive the warning-pulse frames from the mine's existing arming/fuse state
    (slow pulse while arming, fast when armed/about to detonate).
12. violet-orb.png -> Weapon Core pickup (`Pickups`, `kind === 3`). Loop while available.
13. pod-burst.png -> when a `pod` dies, play once at its world position (rx() for render x), then remove the
    effect. Spawnling spawning unchanged.
14. swarm-burst.png -> when a `swarm` or `spawn` enemy dies, play once at its world position, then remove.
Pickups kind 0 and 2, turrets, boss, hive keep current art.

## Checks
- Each of the 6 assets appears through its hook in a live run (force a pickup of kind 1 and 3 with
  `__DR.Pickups.spawn(x,y,kind)`, spawn a mine with `__DR.Mines.spawn(...)`, kill a pod and a swarmer).
- One-shot bursts are removed after their last frame (no leaked sprites: count scene children before/after).
- Mid-run toggle to EXISTING VISUALS and back: HUD and world switch, game state (score, wave, lives, bombs,
  enemies, pickups, mines) unchanged.
- Missing-PNG fallback for one HUD icon and one world sprite; zero page errors.
- Also run a regression on part 1: all 8 actor sprites still show.
