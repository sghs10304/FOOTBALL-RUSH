Original prompt: 이제 제작 시작하자 — FOOTBALL RUSH, 단계별 확장 가능한 3D 웹 축구 게임.

## Phase 0–1
- Browser-independent fixed-step core and tuning separated from input/HUD/rendering.
- Original low-poly procedural training arena and articulated player.
- Movement, possession, charge/release shots, stamina, walls, scoring/reset, graphics levels, touch controls.
- Seven initial automated simulation tests.
- Next: verify gameplay in an actual WebGL2 browser and measure draw calls/FPS on Chromebook; tune first touch and shot feel, implement authoritative multiplayer vertical slice.
- Local headless Chromium dependency unavailable in this environment; no browser FPS claim.

## v0.2.0 — broadcast camera and team control
- User chose one human controls each whole team (not one human per footballer).
- Fixed sideline broadcast camera, screen-relative arrows, D/S/W/A, E sprint, Z+D curved shot, Q+D chip, Q player switching.
- Three teammates, simple supporting movement, directional pass targeting, receiver auto-selection, independent ball integration and periodic dribble contacts.
- Opposing AI, actual full matches, defense and networking remain future phases. Player models remain provisional; only jersey numbering changed.
- Local unit tests now cover team selection, shots, curves, pass reception, dribble continuity and legacy boundaries. Browser verification remains blocked by missing local Chromium.
