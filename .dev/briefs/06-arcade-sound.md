Rework the procedural sound effects in /workspace/index.html (SKYWARDEN, single-file Three.js game) into a
punchy early-1980s arcade style. All audio is synthesized with Web Audio in the `Audio` object
(roughly lines 545-770: laser, enemyShot, explode, hit, shieldHit, abduction, rescue, land, bomb,
hyperspace, mutate, wave, upgrade, bossAlert, bossHit, planetDeath, death, overheat, ui, pickup,
engineStart/engineUpdate, music tick). Read /workspace/DEVELOPMENT_STATE.md first.

Hard rules:
- ORIGINAL sounds only. Do not try to reproduce or imitate any specific existing game's sound effects
  or music note-for-note; aim for the general era style (square/saw/triangle oscillators, pitch sweeps,
  bit-crushed noise, short envelopes). No audio files, no samples, no data: URIs: everything stays
  synthesized in code.
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Keep every existing method name and signature and every call site working (pan argument etc.).
- Keep the master/sfx/music gain chain, SET volumes, mute and the compressor.
- Mobile-friendly: cap simultaneous voices (e.g. a small voice limiter: max ~4 concurrent lasers,
  ~6 explosions; drop or steal the oldest), reuse the shared noise buffer, disconnect nodes on `ended`.
- Short headless check only (page boots, zero errors, every Audio method callable once without throwing
  after `Audio.unlock()`). Append a short note to DEVELOPMENT_STATE.md and end with a summary listing each
  sound and how it is built (waveform, sweep, envelope, length).

Sound design targets (each short and distinct, so the player can tell events apart by ear):
- laser: very short (60-90 ms) bright zap: square/saw sweeping down fast from ~2.5 kHz, tiny noise click
  at the start; slight random pitch variation per shot so rapid fire doesn't sound like a buzz.
- enemyShot: softer, lower "pew" (triangle, upward blip), quieter than the player laser.
- explode: crunchy bit-crushed noise burst (WaveShaper or sample-and-hold style stepping) through a
  falling low-pass, plus a low sine thump; `size` scales length (0.3-1.2 s) and pitch.
- hit: short metallic tick. shieldHit: bright ring with fast vibrato.
- abduction: urgent two-tone warble alarm (~0.8 s) that clearly means "a colonist is being taken".
- mutate: nasty descending warble. land/rescue: rising happy 3-note arpeggio. pickup: quick sparkle.
- bomb: huge wide noise blast with long falling low-pass tail plus a sub-bass drop (~1.5 s).
- hyperspace: rising-then-falling sci-fi sweep with heavy vibrato (~1 s).
- death: long descending sweep into crushed noise. planetDeath: long rumbling collapse (2-3 s).
- wave/upgrade/bossAlert: short fanfare / klaxon cues. overheat: falling buzzer. ui: tiny blip.
- engine: low pulsing square/saw hum whose pitch and filter follow throttle; quiet, never masks SFX.
- music: keep the existing scheduler but make the backing loop sparse and low so SFX stay on top.
