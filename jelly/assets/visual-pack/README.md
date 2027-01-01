# Jelly Battle visual pack (candidate; not deployed)

Artwork is separated from the game engine. Replace one WebP at the same path and dimensions listed in `manifest.json`. Map palettes, background references and dot mapping are in `visual-pack.css`; the renderer selects the current world or selected versus skin automatically. No game logic or HTML changes are needed for replacing an existing visual asset. Existing background artworks remain in the parent assets directory with stable names except the new sky backdrop, which is in this pack. Keep image alpha and dimensions; WebP suggested quality 85–90. Use alpha for sprites; the sky background is opaque. Browser caches may retain a previous image until expiry.

* Challenge: 5 world-specific backgrounds and board surfaces; saved versus skin is not changed. Vanilla and strawberry cream tiles alternate; fire markers are warm peach-ivory; sky uses a balanced cloud-island backdrop.
* Versus: 5 background/board skins; theme gameplay and terrain stay as before.
* Terrain: only existing WALL cells render objects. No playable grid beneath these objects. Exact 2×4 rectangle = island, 2×2 three-wall L = lake (mirror as needed), exact 3×3 five-wall elbow/zigzag = ridge. Unmatched walls render single scenery rocks. Grouped images are clipped to blocked cell rectangles and do not intercept input. Chests are archived assets, not shown and not rewards.
* Sky shield: same existing ICE2/ICE1 hit state, different pearl/gold visual. No rule changes.
* Normal placement circles only; neutral gold and item targeting semantics are preserved.
* Existing stage/tile/character rules are unchanged; normal gold rendering remains unchanged. Original ICE art remains for ice kingdom. Optional replacement ice assets, unused alternative markers and chest designs are listed in the catalog.

Run `node jelly/assets/visual-pack/verify.mjs` from checkout root for source and terrain mapping checks. Open an actual private candidate in a supported browser for mobile QA before any release. Production stays on main. Only merge/deploy after the owner explicitly requests it.
