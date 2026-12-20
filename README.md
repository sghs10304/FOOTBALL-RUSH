# FOOTBALL RUSH
Original low-poly 3D browser football game. Phase 0–1 / pre-alpha v0.3.1.

## Run
Serve the repository over HTTP (`npm run dev`, then http://localhost:5173).
The frontend is static and can be served from GitHub Pages root. Three.js is loaded at a pinned version from jsDelivr; an internet connection and WebGL 2 are required.

## Play
Arrow keys: screen-relative movement (attack right). E/Shift: sprint. Space + arrows: close control. E + Space: quick close control. D: charge and release shot. S: short pass; W: through pass; A: lofted pass. Z+S: driven pass. Q+W: lofted through pass. Z+D: curved shot. Q+D: chip shot. Tap Q: switch player; passing automatically switches to the receiver. R resets positions; F fullscreen. Touch controls available on touch devices. Three teammates are provided for offline practice. The ball is integrated independently between periodic foot contacts.

## Architecture
- `src/core/config.js`: shared field and tuning constants.
- `src/core/simulation.js`: deterministic fixed-60 Hz simulation and serializable state, no rendering or browser references. The future server will run the same logic; network transport is not yet implemented.
- `src/input/controls.js`: keyboard and touch to simulation input.
- `src/view/`: original procedural arena, models and render-only animation.
- `src/main.js`: lifecycle, fixed-step loop, HUD, test hooks.
- `tests/`: dependency-free simulation tests; run `npm test`.

## Roadmap
1. Training ground prototype: ball control, shooting, sprint, camera, score, graphics options.
2. Team-versus-team multiplayer vertical slice (one human controls their entire team per Chromebook): authoritative game server, input sequencing, reconciliation, snapshots, interpolation, latency tests. Start with 3-a-side.
3. Rules, passing, opponent/keeper AI, small-sided matches.
4. Presentation and performance on actual low-end devices.
5. Player roster, earned progression and deterministic upgrades.
6. Clubs, seasons, accounts, ranked play.

No player assets are taken from existing games. This is an original training-ground prototype, not a full football match. No live server or accounts yet.
