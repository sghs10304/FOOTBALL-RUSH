# FOOTBALL RUSH
Original low-poly 3D browser football game. CLUB & IMMERSION v2.0.2.

## Run
Serve the repository over HTTP (`npm run dev`, then http://localhost:5173).
The frontend is static and can be served from GitHub Pages root. Three.js is loaded at a pinned version from jsDelivr; an internet connection and WebGL 2 are required.

## Play
Attack to the right with the arrows. E sprints. Space keeps touches close. C shields and H pushes the ball ahead. Use Shift with arrows for skills. Tap Q to request a run. Hold and release D for a shot, or press S while charging D to fake it. D automatically selects an aerial finish from ball height, orientation and movement.

| Key | Attack | Defence | Keeper holding ball |
| --- | --- | --- | --- |
| S | Short pass | Switch | Roll |
| W | Through ball | Hold to rush keeper | Drop to feet |
| A | Loft / cross | Slide | Throw long |
| D | Shoot | Pressure / clear | Punt |
| C | Shield | Jockey / challenge | — |
| Space | Close control | Standing tackle | — |
| Q | Run | Second defender | — |
| Shift + arrows | Skill | Directional switch | — |

Z+S drives a pass, Q+W lifts a through ball and Z+A crosses low. Z+D curls a shot and Q+D chips it. On corners aim with arrows, use A to cross, Space+A to keep it low, Z to reverse spin, S to play short or D to shoot. Press Enter or use the on-screen button once to go from celebration to highlight, then again to resume. Either scene can play out by itself. Online matches omit highlights and require both votes for a celebration skip. F toggles fullscreen.

## Energy and movement
The number beside the local player name shows short-term energy. Sprinting, turning sharply at speed, jumping, tricks and challenges cost energy. Movement speed relative to individual top speed drives the drain. Release E to recover while running back. Stopping recovers energy faster. Restarts restore some energy. At half time the short-term meter fills and 45% of accumulated load carries over. Load affects recovery speed only.

Speed penalties ease in below 42%. At empty energy the sprint cap is still 89.5% of fresh pace and regular movement retains 97.5%. Sprint, skills and defensive actions remain available. These values are tuned for the short 5v5 pitch.

## Squad and match rules
Open My Team, choose a shape and click a slot. Filter or sort the pool and place a player, or drag between slots. Save commits the four field identities to the existing `rush.lineup` key and the formation to `rush.shape`. Invalid data falls back to the original four and 1-2-1. Cards use game-specific ratings. Red cards only affect this match.

The keeper has eight seconds in hand before an opposing corner. A deliberate teammate pass is played with the feet. Illegal handling in the box gives an indirect free kick. A second yellow removes the player. A keeper dismissal or fewer than three remaining players ends the match. Added time is capped at 12 seconds per half with up to 2.4 seconds for a final attack. The offline goal replay stores up to 180 samples. Online play keeps the shared goal clock.

For online play use matching v2.0.2 frontend and Worker builds. The join payload adds a validated formation, and new defensive inputs need the updated Worker. Updating static assets alone leaves the server on its existing rules. This branch does not deploy either component.

## Architecture
- `src/core/config.js`: shared field and tuning constants.
- `src/core/simulation.js`: deterministic fixed-60 Hz simulation and serializable state, no rendering or browser references. A Durable Object per room runs this same simulation for both online teams.
- `src/input/controls.js`: keyboard and touch to simulation input.
- `src/view/`: original procedural arena, models and render-only animation.
- `src/main.js`: lifecycle, fixed-step loop, HUD, test hooks.
- `tests/`: dependency-free simulation tests; run `npm test`.

## Night League
Play four outfielders and one goalkeeper per side on a 56 × 34 m pitch. Two 90-second periods use a live-ball clock with automatic breaks. A tied match ends on the next goal. The view stays oriented to attack right. Restarts, attacking last touches, free kicks and penalties follow simplified small-sided rules. No offside or in-match substitutions. Players control their own throws, corners and goal kicks. Attacking free kicks and penalties are controlled by the player.
- B switches between match and practice. R starts over. T switches to timed drills and ends the current match.
- A shot or pass reaches full charge in 0.70 s. Power shots use ticks 28 to 31 of 42.
- Match report includes both teams, goals, shots, passes, saves, recoveries and time in possession including loose-ball transitions. MVP is the highest rated player. Ratings are game-specific.
- Core modules match.js and tactics.js handle match state and team decisions separately from the WebGL renderer.

## Historical release notes
Earlier controls and feature limits below describe their respective versions. The current controls are listed above.

## Run & Cut (v0.7.0)

- Tap C with a direction to push the ball. E + C pushes further and consumes more stamina. Space keeps it short. The ball travels independently, so commit to the chase before cutting.
- V toggles between broadcast and a closer sideline view. Direction keys remain screen-relative.
- T starts or exits the time trial. Dribble through each lime gate towards the right goal and score. R retries. The best time lasts until the page reloads.

## Aiming (v0.7.0)

The broadcast camera follows play on a 56 × 34 m pitch. Hold D, S, W or A to maintain your current velocity while aiming. Use the arrows to change the kick direction, then release. The continuous bar with faint quarter marks fills in 0.70 s. Release a normal or curved shot in the cyan 66–74% zone for extra power. The last segment is risky. Filling it completely removes assistance and sends the ball high. A cyan ring marks the intended receiver. An empty lane permits a pass into space.

## Night training
The practice keeper tracks shots, dives and parries. Timed gate runs keep the open goal.
Edit profiles in src/view/kit.js to vary height (cm), weight (kg), relative arm and leg lengths and face on one shared rig. Body proportions are visual only. Player cards are outside this release.

## Touch and player preview (v0.7.0)

- Enter a direction as a pass arrives. Space cushions the reception, and sprint leads into open space.
- Hold H to shield. While in possession hold Shift and tap a side relative to your facing for a body feint. Tap forward then a side for a stepover, or back, side and forward for a roulette. Release Shift and steer out. Each step has a 430 ms input window. Touch devices retain gesture shortcuts.
- Open #model or press M to pause and inspect Mbappé. Drag to orbit and toggle face or full length. Escape returns to play.
- The [club profile](https://www.realmadrid.com/en-US/football/first-team/players/kylian-mbappe) supplies 178 cm, 75 kg and shirt 10. The head contour mesh and UV atlas use the supplied references. Limb proportions are visual estimates. Internal simulation IDs remain stable when shirt numbers change.

## Versus AI (v0.8.0)
The two red outfield players press, cover and counter towards the left goal. Press B or tap the mode label to toggle between AI and keeper practice. Position resets on mode changes. Time trial excludes opposing players. This legacy drill has been superseded by the 5v5 match.
- Defend with Space for a light challenge or shoulder contest, D for a standing tackle, A for a slide, C to jockey, Q for second-player pressure, S to switch, and E to sprint.
- With the ball, Space is close control, D shoots, A lobs and C pushes. Shift is reserved for skill commands. The team's test rating is three stars. Feint and stepover require two stars and roulette requires three.

## Online friendlies
Use 방 만들기 to host, then share the invitation link or 8-character code. Each browser controls one team attacking to the right. Exiting ends the room. Sessions are ephemeral, with a 25-second grace period for a dropped connection in the same tab. No account or permanent match storage is used.

The Pages frontend connects directly on room creation or join. The /health endpoint reports server availability. Deploy server/worker.js with the included wrangler.jsonc (SQLite Durable Object binding ROOMS). Set the permitted Pages origin in the worker and the corresponding WSS endpoint in src/online.js together. The server accepts only input commands and sends views at 30 Hz. Local AI, practice and the model viewer work without a room server.

## Night League 1.4
- Public rooms appear in the online directory for up to five minutes while waiting. Uncheck 공개방으로 만들기 to use an unlisted invite. A listed room is removed when paired or disconnected.
- The room still advances at 60 Hz and sends at 30 Hz. The presentation clock buffers jitter, with bounded extrapolation. At sustained low frame rates medium mode reduces render resolution in online play. The studio retains high-detail meshes.
- The supplied Ronaldo front, profile and rear views drive a separate head mesh and texture. Shirt 7 plays on the left for RUSH. Use 선수 3D to switch models.
- Slide, standing tackle and shoulder challenges share recovery across switches (2.4, 0.95 and 0.65 seconds respectively). Aerial passes guide the runner toward the bounce while retaining first-touch direction.
- Publish version.json with a higher semantic version and short Korean notes together with each client release. The notice checks on startup, on returning to the tab and every three minutes. Active games and waiting rooms defer the prompt. Later dismisses it for this page session.

### 1.5.0
스쿼드 관리에서 위치와 선수를 고른 뒤 저장하면 AI전과 온라인전에 적용됩니다. 등번호는 포지션 슬롯 기준입니다. 골키퍼는 고정됩니다.
코너킥은 방향키로 목표 지점을 이동하고 A 또는 D로 세기를 정합니다. Z를 누른 채 차면 회전이 반대가 됩니다. S는 숏 코너입니다. 크로스가 내려올 때 D로 헤딩합니다. ↑↓로 골대 양쪽을 노릴 수 있습니다.

### 1.6.0 — NEXT GEN PRESENTATION

스쿼드 관리에서 포지션을 누르고 이름 또는 포지션으로 검색하세요. 선수 카드를 고르면 상세 정보와 3D 보기가 열립니다. 배치 또는 교체 후 저장하면 다음 경기부터 적용됩니다. 기본 복원도 저장 전에는 취소할 수 있습니다. 보유 능력치나 경기 성능에는 변화가 없습니다.

설정 · 조작법에서 선수 이름, 양 팀 정보, 레이더, 네트워크 상태, 조작 안내와 UI 크기를 변경합니다. 레이더에서 원은 우리 팀, 사각형은 상대 팀입니다. 속이 빈 삼각형은 공에 가장 가까운 다음 전환 후보입니다. 그래픽 높음에서만 방향광 그림자 맵을 사용합니다.

득점 연출은 기본 5.5초입니다. Enter 또는 건너뛰기를 누르세요. 온라인에서는 양쪽이 같은 골에 동의하거나 시간이 끝나야 서버가 재개합니다. 자책골은 득점 정보만 표시합니다. 기존 웹 클라이언트에는 2.1초 범위로 환산한 카메라 시간이 전송됩니다. 기존 서버에서는 짧은 연출이 유지되며 온라인 스킵과 도움 표시에는 새 Worker가 필요합니다.

- Static portraits live in `art/faces/`. The base portraits are keyed by identity. The city- variants are for visiting kits. Match numbers and roles follow slots.
- Run `npm test` for simulation, wire, compatibility and presentation checks. Deploy the Worker and static client separately using the existing deployment steps. Updating a source branch alone does not upgrade active rooms.

## CLUB & IMMERSION v2.0.2
Open MY CLUB to edit the crest and home, away and keeper kits, check separate AI and online history, or link a guest account. The server validates squad and club edits. Only completed eligible matches earn XP. Level cap 100. Browser data alone cannot award XP. See [Worker and D1 setup](server/README.md) before deployment. Review likeness and asset rights before public distribution.
Use Escape or II for the match menu. Online play continues. Switch or press while the opposing keeper holds the ball and challenge after release. Approach a shielded player from the side. Use D and up/down to direct a header. Run npm test with Node 24 and node tests/flow.cjs with Playwright for the local integration test.
