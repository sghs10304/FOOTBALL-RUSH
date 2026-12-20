# FOOTBALL RUSH
Original low-poly 3D browser football game. Phase 0–1 / pre-alpha v0.1.0.

## Run
Serve the repository over HTTP (`npm run dev`, then http://localhost:5173).
The frontend is static and can be served from GitHub Pages root. Three.js is loaded at a pinned version from jsDelivr; an internet connection and WebGL 2 are required.

## Play
WASD or arrows: movement. Shift: sprint. Space: hold to charge, release to shoot. C + Space: lob (hold C at release). Q/E or drag: aim camera. R: reset to kickoff without clearing stats. F: fullscreen. Touch controls available on touch devices.

## Architecture
- `src/core/config.js`: shared field and tuning constants.
- `src/core/simulation.js`: deterministic fixed-60 Hz simulation and serializable state, no rendering or browser references. The future server will run the same logic; network transport is not yet implemented.
- `src/input/controls.js`: keyboard and touch to simulation input.
- `src/view/`: original procedural arena, models and render-only animation.
- `src/main.js`: lifecycle, fixed-step loop, HUD, test hooks.
- `tests/`: dependency-free simulation tests; run `npm test`.

## Roadmap
1. Training ground prototype: ball control, shooting, sprint, camera, score, graphics options.
2. Multiplayer vertical slice: authoritative game server, input sequencing, reconciliation, snapshots, interpolation, latency tests.
3. Rules, passing, opponent/keeper AI, small-sided matches.
4. Presentation and performance on actual low-end devices.
5. Player roster, earned progression and deterministic upgrades.
6. Clubs, seasons, accounts, ranked play.

No player assets are taken from existing games. This is an original training-ground prototype, not a full football match. No live server or accounts yet.
