Rebrand the game in /workspace/index.html. It currently presents itself as a tribute/remake of a
specific 1981 arcade game ("DEFENDER", "A TRIBUTE TO WILLIAMS ELECTRONICS", "The original Defender
experience", its enemy names). It must become an original game called SKYWARDEN. Gameplay stays as is;
only player-visible names and text change.

Rules:
- Do NOT run any git command and do not touch /workspace/.git. The host commits your work.
- Change player-visible strings only (HTML text, titles, alerts, banners, HUD labels, `name:` fields,
  leaderboard/empty-state text, mode descriptions, tooltips). Do NOT rename JS identifiers, object
  keys or functions (`Humanoid`, `ETYPES.lander`, etc.); that would risk breaking the code.
- Verification: one boot check with zero page errors, then grep (case-insensitive) that none of
  these remain in any player-visible string: defender, williams, 1981, humanoid, lander, mutant,
  baiter, bomber, swarmer, "pod", "original".
- End with a short summary of what you changed.

Renames (keep the same casing style the UI already uses, mostly UPPERCASE):
- Game title: "DEFENDER" + "REBORN" logo -> "SKYWARDEN" (one word; drop the REBORN sub-logo or
  replace it with "COLONY DEFENSE GRID" in the same style). `<title>`: "SKYWARDEN". Header comment too.
- Tagline -> "HOLD THE SKY · SAVE THE COLONY".
- Mode names: CLASSIC ARCADE -> "ARCADE"; ENHANCED stays. Rewrite the arcade mode description without
  "original"/"1981"/game references, e.g. "Pure arcade: no shields, no upgrades. Just reflexes, radar
  discipline and keeping your colonists alive." Replace "All six original enemy classes" with
  "Full enemy roster". Remove "PURE 1981 RULESET" -> "PURE ARCADE RULESET".
- humanoid(s) -> colonist(s) everywhere it is shown (HUD "HUMANOIDS", alerts like "HUMANOID ABDUCTION"
  -> "COLONIST TAKEN", "CIVILIAN LOST" -> "COLONIST LOST", controls/help text).
- Enemy display names (ETYPES `name:` and any alert/banner text): LANDER -> HARVESTER,
  MUTANT -> HUSK, BOMBER -> MINELAYER, POD -> BROODSAC, SWARMER -> DART, BAITER -> HUNTER.
  TURRET and SPAWNLING stay. "MUTANT RELEASED" -> "HUSK RELEASED".
- Leaderboard empty state "THE GRID AWAITS ITS FIRST DEFENDER" -> "THE GRID AWAITS ITS FIRST WARDEN".
- `SAVE_KEY` -> 'skywarden.save.v1'.
- /workspace/DEVELOPMENT_STATE.md: retitle to "SKYWARDEN - Development State" and note the rebrand.
