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

## v0.2.1 — team training first
Keep opposing AI and multiplayer on hold. Compare individual controls and outcomes before expanding the match.
Reference: Nexon guide n4ArticleSN=160, https://fconline.nexon.com/news/guide/view?n4ArticleSN=160
Video reference list (metadata only): https://www.youtube.com/watch?v=4A7jsbHj1zE and https://www.youtube.com/watch?v=6hBlu-56kF0
- S, Z+S, W, Q+W and A: compare release speed, height, target, selected receiver and first contact at 2/20/40 ticks. All 15 neutral-input reception cases pass.
- D and Z+D: forward aim assist, opposite curl from each wing. Both wing tests score in an empty goal. Speeds and spin are original tuning, not measured reference values.
- Run npm test for each change. Check real Chromebook controls, latency, camera and frame times separately. Playwright launch currently lacks Chromium.
- Next comparison: first-touch direction, abrupt stopping, sprint touch distance and control switching under directional input.

v0.3.0 – Player meshes only
- Replaced primitive bodies with original section-built geometry for 7, 10, 11. Existing poses, animation and simulation unchanged.
- Checked front, side and back by depth-rasterizing exported triangles with Three core r180. Fixed mirrored jersey digits. Nine rigid meshes per athlete, excluding shadow and selection ring.
- npm test passes. Browser rendering with the configured CDN and Chromebook FPS remain unverified.

v0.3.1 – Change of direction and close control
- Reference for short dribbling combined with sprint: https://fconline.nexon.com/news/notice/view?n4ArticleSN=4706 (test announcement). Video search metadata only. All tuning below is original.
- At 60 Hz, run straight for 120 ticks, measure mean centre separation over the last 60. Space 0.54 m, Space + E 0.58 m, normal 0.80 m, E 1.05 m. Reverse from sprint: first positive velocity tick 18 vs 30 previously; travel 1.15 vs 2.03 m.
- npm test: 25 passing, including 720 timing cases for stops, right-angle cuts and reversals. Verify input feel and frame time on a Chromebook separately.

v0.3.2 – Sprint touch and turn review
- Played local Chromium with Playwright keyboard input and fixed 50 ms intervals using Three r180 and SwiftShader. Production browser WebGL disabled. Reference video stalled. Nexon developer notes on sprint separation: https://fconline.nexon.com/news/play/view?n4ArticleSN=21
- Hold Shift+Right for 1.5 s, then Shift+Left for 1.25 s, then release. Review at 2.0 s: old ball trails the turned runner, new ball leads to the left. Plant foot still slides. No measured FC Online parity.
- Ball radius reduced from .22 to .155 m for broadcast readability. Check goal margins and lofted passes during subsequent play reviews.

v0.4.0 – Run & Cut
- Original short or long push, acceleration, and free-ball recovery. Reference for the input distinction only: https://www.playrematch.com/post/patch-7-notes-1-202-000
- Ankle and spine pivots, two-bone running gait, close camera, three-gate timed run.
- Chromium keyboard playback using local Three r180, SwiftShader and fixed steps. Matched-camera comparison with 0.3.2, sprint push, turn, short touch, and stop. Corrected the first recovery touch and 45-degree turns after watching the first attempts.
- Completed the three gates and scored at 5.03 seconds of simulation time. 29 tests passed. Real-time Chromebook performance, native game feel and production CDN rendering remain unverified.

v0.5.0 – Broadcast framing and kick control
- Camera and overhead cue reference: https://m.fconline.nexon.com/news/notice/view?n4ArticleSN=3975 . Four segments, assistance, pitch dimensions, trajectories and timings are original tuning.
- Local Chromium keyboard playback: keep facing right, hold S and switch from up-right to down-right. Preview changes 10 to 11, then 11 receives. From the same run, 36 ticks of D scored and 54 ticks cleared the bar. The time trial remains completable.
- 37 tests. Playback used fixed simulation steps, SwiftShader and Three r180. No physical Chromebook FPS measurement.

v0.5.1 – Running kick aim
- Preserve velocity and heading while winding up and on release. Keep normal leg motion when moving. Stationary aim remains stationary.
- One rectangular fill with a black background, white border and translucent quarter marks. Existing power thresholds are unchanged.
- Local Chromium keyboard playback with fixed time steps, Three r180 and SwiftShader. 7 ran from z=1.50 to -5.46 while aiming first at 10 then 11. 11 received the pass. Repeated with D. Tests include mid-acceleration diagonal motion and release.

v0.5.2 – Kick rendering hotfix
- Reproduced the charging freeze in Chromium by serving the 0.5.0 aim module with the 0.5.1 page. The old renderer tried to style missing segments, throwing on each frame of S or D. This is a reproduction, not a confirmed cache inspection on the affected device.
- Versioned the entry, stylesheet and module graph. A missing power meter no longer interrupts drawing.
- Repeated real-time S/D/S/D keyboard runs under simulated stale cache and missing meter, no page errors. Local Chromium with SwiftShader and Three r180. 43 node tests passed.

## v0.6.0 — Night training
- Configurable shared player rig, bright stadium and procedural skyline, contextual S, Q runs, timed power shots, scoop turn and keeper with rebounds. Goal camera, sound and scoring callouts.
- 50 Node tests passed. Local Chromium keyboard checks with Three r180 and SwiftShader covered sprint to corner power goal, S cancel, Q run, pass and switch, central save, brace and hat trick. Production CDN version and Chromebook hardware performance remain unverified.

## v0.7.0
- Added directed reception, foot choice, turn planting, shielding and three dribble moves with keyboard and touch support.
- Tested the shared rig with a custom head and an interactive full-length and portrait view.
- 58 Node tests passed. Local Chromium with Three r180 and SwiftShader verified desktop inputs, touch emulation, model rotation, goal and save sequences. Physical Chromebook and live CDN not tested.

## v0.8.0
- Replaced J/K/L with heading-relative Shift gestures. Added AI counterattacks, defense controls, practice toggle and stronger keeper responses.
- Camera impulse now applies after smoothing without feeding back into the next frame. Anchored the shot overlay once per kick.
- 67 tests passed. Local Chromium checks covered Shift gestures, winning back possession, pressure, mode switching and AI scoring. At 60 Hz simulation steps, peak camera X displacement per frame over 16 frames after a stationary power shot fell from 1.673 m to 0.103 m. This measures camera motion, not frame time. No physical Chromebook measurements.

## v1.0.0 — Night League
- Default 5v5 match, 90-second halves, live-ball time, goal celebrations on both ends, golden goal, stoppages, whistle, player ratings and rematches. The existing practice and timed drills are accessible via B and T.
- Added coverage, open passing lane evaluation, recovery and give-and-go runs, AI shooting and pass decisions, two mirrored keepers and a 42-tick power meter.
- Verified 83 automated tests, 16 additional varied-input simulated matches and a local Chromium run with keyboard passes, conceded goal, full time report, rematch and practice. Test renderer used Three r180 with SwiftShader. Production CDN and physical Chromebook performance are unverified. No human balance study. Simplified late-challenge fouls and automatic restarts, no offside or bookings.

## v1.6.0 — NEXT GEN PRESENTATION
- Added 22 WebP portraits rendered from the existing detailed models, stable identity metadata, squad filters and draft editing, studio return, match panels, projected indicators and radar. The rush.lineup format remains four unique field IDs.
- Added render-only goal camera presets and poses, scorer and assist records, server-authoritative skip votes keyed by goal tick, legacy visual timing, lineups, break totals and MVP. Simulation and snapshots remain 60 Hz and 30 Hz.
- Added texture reuse, baked turf variation, instanced crowd cutouts, reactive nets and optional shadow mapping. No changes to shot physics or input thresholds.
- 124 tests passed. Local Chromium with Three r186 and software WebGL covered squad changes, studio, skips, all eight field identities in forced goal scenes, golden goal, report, rematch, quality modes and touch emulation at 844×390 and 390×844. The last crowd revision was sampled at 854×480 with 149 calls / 30,556 triangles in play and 40–48 calls for three close-ups. These are individual frames and are not FPS estimates.
- Physical devices, extended memory behavior, public room discovery and live two-device Worker interoperability remain unverified. No deployment included.

## 2026-12-21 · REAL FOOTBALL v2.0.0

Based on main e9bb0fc. Retains the existing 22 portrait files and squad key. No merge from the separate priority-fixes branch. No Worker or Pages deployment.

- Squad draft, five formations, player profiles, dominant foot, movement and stamina, through-ball lead and cross errors. Updated keyboard and touch mappings.
- Keeper possession, rush, handling limits, discipline, free kicks, added time, frame collisions, contextual strikes and bounded offline replay. Server room carries shape and additional input flags.
- Node suite passed 138/138. The new cases cover formation fallback, lead, keeper handling and distribution, restart decisions, dismissal, stoppage time, strike choice, replay wrap, two peers and reconnect.
- Fixed runner at z = -9 m moving at -2 m/s, power 0.48. Ground S/W target separation along z rose from 3.56 m to 6.17 m. This measures targeting, not completion rate.
- Same 60 scripted corner sequences across sides, aim and charge. Goals went from 10 on main to 30 in the first iteration. Tighter marking, pressure error, header speed and keeper positioning brought the count to 6. These scripted sequences do not estimate match-wide conversion.
- Chromium with software WebGL, locally served pinned Three.js. Verified squad placement, mouse drag, save, applied 2-2 lineup, W with a runner, keeper S from seeded possession, staged free kick, forced goal, replay and skip. Checked 390×844 layout without real touch hardware. Sample match draw calls stayed at 148. Triangles measured 30,556 and 30,588 with different lineups. No hardware FPS claim.
- Two browser contexts joined a locally bridged Room with rendering suppressed and manual server ticks. At tick 155 both entered live play. Guest W advanced the same keeper from depth 26.65 to 22.9 at tick 180 in mirrored coordinates. Node peers covered disconnect and resume. Production latency and mixed versions remain unverified.
- A 1,800-step scripted run with packet generation every other tick averaged 2,728 vs 3,128 serialized characters per packet. Check bandwidth on a deployed test environment before rollout.
- Follow up on real Chromebook and phone input, player-driven match balance, motion quality, and a live two-device Worker match. Keeper foot controls use simplified timing. Offline replay is intentionally excluded from network games.

## 2026-12-21 · v2.0.1 · Match polish

Started from 89916c5 after the v2 merge. No player art or saved squad changes. No production deploy.

- Separated head, neck and wrist pivots. Blend joint rotations from a clean target pose, follow the ball, adapt stride to leg length and use the ball contact event for boot reach. The field-level outfield model batches the hand with the forearm. Detailed models and keepers keep an articulated hand. Added contextual low, off-balance and half-volley finishes.
- Replaced the sprint cutoff with a smooth reserve curve. Accumulated load modifies recovery. The same functions drive both teams. The training test now checks a modest one-second cost and full recovery instead of requiring a loss over 15 points.
- Staged player deceleration and end reactions separately from the authoritative restart. Adjusted defensive cover, marking and corner positioning. Added a timed jumping wall with swept ball contact and explicit AI free kick decisions.
- Offline Enter or the visible button advances one goal scene at a time. Kept the online vote unchanged. Highlights remain offline. The replay uses the recorded shot, ball and goal end to frame its camera.
- 150 Node tests passed. Joint poses are procedural. Naturalness across every avatar, prolonged device performance, real touch input and a live two-device Worker game remain unverified.
- Straight-line core comparison, default slot 7, no ball or pitch boundaries, 60 steps/s. After six seconds of sprint the reserve changed from 5.00 to 57.62. After 20 seconds speed changed from 5.36 to 8.92 m/s. Three seconds of normal running then restored the reserve to 30.36 instead of 9.50. This is a controlled comparison, not a match average.
- Ran scripted 60 Hz matches to completion in all five shapes (three AI, two local dual-input simulations). The 2-2 game reached a 2-1 result at tick 18,134 in extra time. No invalid positions or energy values detected.
- Headless Chromium with software WebGL, local pinned Three.js, simulated keyboard and button inputs. Checked sprint and moving recovery, a seeded free kick blocked by the jumping wall, two staged goals and separate skips by Enter and click. The sampled sprint frame used 155 draws after batching, down from 171 in the first articulated build. This is not a device FPS measurement.

## 2026-12-22 · v2.0.2
Integrated the four upstream source changes through 41ed0d6 into the f9c4a67 working tree. Added club accounts, D1 results, crest and kit editing, 15 player identities, presentation, movement, fouls and full viewport. Updated keeper pressure, C shielding and headers. 187 Node tests passed. Scripted corners scored 19/120 on 41ed0d6 and 42/120 here. Local Chromium + SQLite flow passed including accelerated match clock and offline recovery. Software rendering 960x620 sampled 6.78 FPS, 147.5 ms/frame, 143 draw calls at sample end. Hardware targets, two-browser live session, real providers, D1 deployment and distribution rights remain unverified.
