Polish SKYWARDEN (/workspace/index.html) based on the owner's feedback from playing on desktop and an iPhone.
Read the newest sections of /workspace/DEVELOPMENT_STATE.md first (sprites skin, TUNING object, touch).

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Keep: rx()/dxw() wrap rule, VISUALS toggle (GENERATED SPRITES default / EXISTING VISUALS = today's look),
  touch controls, enemy AI from batch 11. New numbers go into the TUNING object.
- Short headless checks (step the sim manually; SwiftShader is slow). Append a section to DEVELOPMENT_STATE.md.
  End with a summary: root causes, changes, measurements.

## L1 - Laser covers the ship and does not start at its nose
Measured at 1022x806 while flying right at full speed and firing: the ship is hidden under the beam. Each
player bullet's streak tail is anchored at the world point where it was fired and grows backwards; the ship keeps
flying forward (600 u/s) past that point, so the tail ends up behind the nose and is drawn over the ship.
Fix in `Player.fire` / `Bullets.update`:
- Bullet velocity inherits the ship's horizontal velocity (vx = dir*speed + Player.vx).
- Every frame clamp the streak's tail so it never extends behind the ship's CURRENT nose
  (`Player.x + dir*noseOffset`, using the visible sprite/mesh nose, measured from the sprite cell when the
  sprite skin is on) while the bullet is still near the ship; muzzle y = ship centre line of the sprite.
- Draw player bullets behind the ship sprite (renderOrder) as a safety net.
Check: in frames 1-10 after firing while moving at full speed both directions, tail x is always ahead of the nose.

## L2 - (moved)
Pixel-art effects are handled by the next batch (full 2D pixel-art presentation). Do not change FX,
particles or bloom in this batch.

## L3 - No sound on mobile (iPhone)
Today `Audio.unlock()` runs from `pointerdown`/`keydown`/button `click`. On iOS Safari (and inside the sandboxed
claude.ai page frame) the AudioContext only starts from a real user activation (`touchend`/`click`), and Web Audio
is also silenced by the ringer switch unless an HTML media element has played.
Fix:
- Unlock on `touchend` AND `click` AND `keydown` (capture phase on document), keep listening until
  `ctx.state==='running'`; call `ctx.resume()` inside the gesture handler synchronously, then play a 1-sample silent
  buffer through the graph.
- Also start a looping silent `<audio>` element (tiny inline data: WAV) inside the same gesture and set
  `navigator.audioSession.type='playback'` when available, so iOS routes Web Audio to the media channel.
- Resume the context on `visibilitychange`/`pageshow` when it becomes visible again (iOS suspends it).
- If audio is still locked when a run starts, show a small "TAP FOR SOUND" toast that unlocks on tap.
Check: in headless with a mobile UA the context reaches `running` after a dispatched touchend/click; no errors.

## L4 - Ship a bit too slow now
Batch 11 set top speed 600 u/s. Raise horizontal top speed to ~720 u/s (boost x1.5), acceleration so full speed takes
~0.35 s, keep the coast and quick reverse; vertical rate ~420 u/s. Keep it all in TUNING.
