Fix two small phone-layout glitches in /workspace/index.html (SKYWARDEN). Seen in phone landscape emulation
(740x360, touch). Read /workspace/DEVELOPMENT_STATE.md first.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- CSS/markup changes only where possible; desktop (1280x720) must look exactly as before.
- Short headless check at 740x360, 844x390, 667x375 and 1280x720: zero page errors. Append a short note to
  DEVELOPMENT_STATE.md. End with a summary of what changed and the measured rects.

## P1 - LAUNCH / BACK buttons overflow the mode panel
In `#ovMode` at 740x360, after choosing ARCADE: the "LAUNCH PILOT" and "BACK" buttons stick out past the left
and right edges of the panel border, and a stray teal bar is visible along the bottom inside the panel.
Make both buttons sit fully inside the panel (side by side, each ~half the inner width with a gap, or stacked),
remove/contain the stray bar, and keep everything visible without scrolling. Acceptance: every button's
getBoundingClientRect() is inside the panel's rect at all three phone sizes.

## P2 - Radar caption overlaps itself
On touch layouts the radar moved to top-centre (~296x67). Its caption `#radarLbl`
("PLANETARY RADAR · FULL SURFACE" + `#radarStat` "SECTOR 01"/"TERRA-9") is squeezed to 6px and the two spans
overlap each other and the radar frame. On touch layouts use a short caption (e.g. "RADAR" left, sector right),
min font-size 8px, single line, no overlap (check the two spans' rects do not intersect and stay inside
`#radarWrap`), and it must not cover the COLONISTS counter or the WAVE label.
