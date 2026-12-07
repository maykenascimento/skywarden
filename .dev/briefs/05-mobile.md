Make /workspace/index.html (SKYWARDEN, single-file Three.js game) fully playable on a phone. Today there are
no touch controls at all (only keyboard/gamepad; `Input.axis()` reads keys + `Gamepad.poll()`). The owner will
test on a real phone. Read /workspace/DEVELOPMENT_STATE.md first.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Desktop behaviour must not change. Touch UI only appears on touch devices
  (`matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0`) and hides when a key is pressed.
- Keep it one file, no new libraries. Short headless checks only. Append to DEVELOPMENT_STATE.md.
- End with a short summary of what you added and what you measured.

## M1 - Touch controls (Pointer Events, multi-touch, pointerId tracking, setPointerCapture)
- Left ~45% of the screen: floating virtual joystick (base appears where the thumb lands, knob follows,
  ~110 px radius, dead zone). Feed it into `Input.axis()` as an analog source, the same way Gamepad is.
- Right side, thumb-reachable: big FIRE button (hold = auto-fire, sets `Input.keys.fire`), SMART BOMB,
  HYPERSPACE; in enhanced mode also BOOST and WEAPON. Each ~64-84 px, semi-transparent, lights when pressed,
  sets `Input.pressed`/`Input.keys` like the keyboard does.
- A PAUSE button in a top corner (not under the HUD text).
- Release every touch key on pointerup/pointercancel/lostpointercapture, on blur and visibilitychange
  (do not repeat the stuck-key bug D13).
- Respect safe areas: `env(safe-area-inset-*)` padding (viewport-fit=cover is already set).

## M2 - Layout on small screens
- Menus: `.btn` has `min-width:340px`; make buttons/cards/panels fit `min(..., 90vw)`, panels scroll when
  taller than the screen, mode cards stack vertically in portrait, tap targets >= 44 px.
- HUD: for viewports <= 900 px wide or <= 500 px tall use smaller fonts, a narrower/shorter radar, and keep
  alerts out of the centre of the playfield. The touch buttons must not cover the score/lives.
- `layoutCamera()` must keep using the real free space so the ground..PLAY_H band stays fully visible.
- Portrait during play: show a "ROTATE YOUR DEVICE" overlay and pause; resume on landscape.
- Disable page zoom/scroll/pull-to-refresh/long-press menus/text selection
  (`touch-action:none`, `overscroll-behavior:none`, `-webkit-touch-callout:none`, no double-tap zoom).
- Add `<meta name="apple-mobile-web-app-capable" content="yes">` and
  `<meta name="mobile-web-app-capable" content="yes">`. Request fullscreen + landscape orientation lock on the
  first tap of START where the browser supports it (ignore failures; iPhone Safari has no element fullscreen).

## M3 - Performance on phones
- On touch devices default quality to the medium preset and cap renderer pixel ratio at 1.5.
- Use the existing auto-quality (`G.autoQuality`, `G.lowFrames`) so sustained < 45 fps drops one quality step.

## Acceptance (Playwright mobile emulation, e.g. 844x390 and 390x844, isMobile:true, hasTouch:true)
- Title, mode/difficulty select, settings and leaderboard are fully visible and tappable (use page.tap).
- In a game: a touch drag on the left half (CDP `Input.dispatchTouchEvent` touchStart/touchMove/touchEnd)
  moves the ship; holding FIRE fires; BOMB and HYPER work; lifting every finger leaves `Input.keys` all false.
- Portrait shows the rotate overlay. Zero page errors. Desktop 1280x720 unchanged (no touch UI shown).
