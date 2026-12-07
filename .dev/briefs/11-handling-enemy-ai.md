Make SKYWARDEN (/workspace/index.html) feel like a tense classic side-scrolling planet-defense shooter. The owner
played it and reported: the ship is too fast and hard to control; many enemies just sit on screen and few
move; enemies don't attack; the game is boring. Read /workspace/DEVELOPMENT_STATE.md first.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Keep: rx()/dxw() wrap rule, sprite skin + VISUALS toggle, touch controls, scoring, sounds.
- Put all tuning numbers in ONE commented `TUNING` object near the top of the script so they are easy to adjust.
- Headless checks: SwiftShader runs at 2-5 fps, so measure with the sim stepped manually (fixed dt) rather than
  wall-clock. Append a section to DEVELOPMENT_STATE.md. End with a summary: root causes, changes, measurements.

## H1 - Enemies never shoot the player (ROOT CAUSE FOUND)
`EnemySys.shoot(e,tx,ty,speed,color,spread)` calls
`Bullets.fire(e.x, e.y-4, e.z, Math.cos(a)*speed, Math.sin(a)*speed, {life:3.4,r:7,color}, 'e')` but the
signature is `fire(x,y,vx,vy,wpn,owner)`. The extra `e.z` shifts every argument: owner is never 'e', so every
enemy shot is pushed into the PLAYER pool with vx=0 and a number as `wpn`. Fix the call (drop e.z). Then grep
every `Bullets.fire(` call and make sure each one matches the signature. Check: in 60 s of wave-1 sim, enemy
bullets exist, travel toward the player, and hit/kill an unshielded player.

## H1b - Enemies freeze when the player flies away (ROOT CAUSE FOUND)
Owner: "the enemies start to get stuck when you move". Measured: while the player flies right for 2 s, every
lander's vx decays to 0 and it stops. In the lander patrol branch of `EnemySys.update`:
`if(Math.abs(dxw(e.x,G.camX))>1700) e.dir*=-1;` runs EVERY frame while the lander is beyond 1700 u, so its
direction flips every frame and it jitters in place. Replace with a stable rule: beyond the range, set
`e.dir = Math.sign(dxw(e.x,G.camX))||1` (head back toward the camera). Grep for the same pattern
(`dir*=-1` / `*= -1` inside a distance check) in every enemy type and fix all of them.

## H1c - Landers sit on the ground while grabbing / never fire in ARCADE
- `grab`: the lander settles to the floor (`vx` damped to 0, `vy -70` until floor) and waits up to the 3 s timeout.
  Classic behaviour: after a ~0.4 s lock-on it immediately rises (`ascend`) carrying the colonist.
- Lander fire is wrapped in `if(G.mode==='enhanced' && distP<520)`, so in ARCADE mode landers never shoot.
  Landers must shoot in both modes (H3 rates), enhanced can be a bit more aggressive.

## H2 - Ship handling (Player.update, around `maxS` / `acc`)
Today: maxS 820 u/s reached in ~0.23 s (acc 3500) on BOTH axes, same damping on both, so it is twitchy.
Target the classic feel:
- Horizontal: inertia ship. Top speed ~600 u/s (boost x1.5 in enhanced), acceleration ~1400 u/s^2 so full speed
  takes ~0.4-0.5 s, gentle drag (coasts ~1 s when released), quick reverse: pressing the opposite direction
  applies 2x acceleration until vx changes sign.
- Vertical: no inertia, constant climb/dive speed ~380 u/s while held, stops when released (small 60 ms ease).
- Camera: lead in the facing direction so the ship sits ~30% from the trailing edge and you see ahead (smoothly
  slide the lead when the ship reverses, ~0.6 s), instead of the current small velocity offset.
- Touch joystick: apply a response curve (e.g. |x|^1.6) so small thumb movements give fine control.
Check: time-to-top-speed, coast distance, reverse time, vertical speed, measured in sim.

## H3 - Enemies sit still / too few of them / no pressure
Observed in a real 30 s run on PILOT: only 1-4 enemies active at once, landers spend long periods in
`hold`/`grab` hovering motionless, zero enemy bullets.
Rework `EnemySys.update` behaviours and the wave spawn director so something is always happening:
- No enemy is ever motionless: hover states get a bob + lateral drift; `hold` lasts at most ~1.5 s.
- Landers: drift across the planet hunting colonists, fire at the player every ~2.5-4 s when within ~1.2 screen
  widths (aim with slight lead), abduct as today.
- Mutants (Husk): fast erratic zig-zag dives straight at the player, fire often (~1.5 s).
- Bombers (Minelayer): slow sine drift across the sky dropping mines on a timer.
- Pods (Broodsac): slow drift; burst into 4-6 darts when killed (existing behaviour).
- Darts/spawnlings: chase the player in a loose swarm, occasionally fire.
- Hunters (Baiter): appear if a wave runs longer than ~45 s (and every ~15 s after), match the player's speed,
  fire every ~1 s.
- Spawn director per wave: landers arrive in groups of ~5 every ~10-12 s until the wave quota is met
  (wave 1 quota ~15 landers, +3 per wave), plus bombers/pods from wave 2, with ~6-10 enemies alive at once.
  Spawn mostly ahead of / around the player within ~1.5 screens, with a short warp-in flash, never on top of
  the player.
- Scale fire rates and speeds with difficulty (CADET easier, ACE harder) and wave number.
Check (sim, 90 s of wave 1 + 60 s of wave 2 on PILOT, player invulnerable and idle): average enemies alive,
% of enemies moving each second (target 100%), enemy shots per minute, at least one abduction and one
mutant; and that a non-invulnerable idle player dies within ~60 s on PILOT (so there is real pressure).
