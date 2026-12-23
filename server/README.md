# FOOTBALL RUSH v2.0.3 서버 운영

기존 `ROOMS` Durable Object와 Worker 이름, 클래스, v1 마이그레이션을 유지한다. 새 D1 바인딩은 `DB`다. API가 연결되지 않으면 AI 경기는 기기에서 계속 진행되며 해당 경기 XP는 지급되지 않는다.

## 최초 설정

프로젝트 루트에서 실행한다. 운영 계정과 대상 DB를 먼저 확인한다. 같은 이름의 DB가 이미 있으면 다시 만들지 말고 기존 ID를 확인한다.

```sh
npx wrangler whoami
npx wrangler d1 list
npx wrangler d1 create football-rush-clubs
```

생성한 DB의 ID를 `wrangler.jsonc`에 있는 기존 `d1_databases[0]` 항목의 `database_id`로 설정한다. `binding`과 `migrations_dir`는 유지한다. DB를 중복 등록하지 않는다. 개발용 환경에서 먼저 검증한다.

```sh
npx wrangler d1 migrations apply football-rush-clubs --local
npx wrangler dev --local
```

운영 배포 시에만 아래 명령을 실행한다. D1 테이블 생성 전에 새 Worker를 운영에 연결하지 않는다.

```sh
npx wrangler d1 migrations apply football-rush-clubs --remote
npx wrangler deploy
```

`GET /health`는 코드 버전만 반환한다. 실제 연결 확인에는 게임에서 새 게스트 발급, 구단 편집, 새로고침, 두 브라우저의 온라인 경기 종료 후 양쪽 전적 조회가 필요하다. 게임의 허용 출처는 `https://sghs10304.github.io`이고 Google 인증의 복귀 경로는 `/FOOTBALL-RUSH/`다. 다른 도메인으로 옮기면 `server/api.js`, `src/account.js`, `src/online.js`와 OAuth 등록 정보를 함께 변경한다. 같은 출처의 다른 페이지도 브라우저 저장소에 접근할 수 있으므로 운영용 전용 도메인을 권장한다.

## 선택적 연동

Google OAuth 웹 클라이언트를 생성하고 허용 리디렉션 URI에 `https://football-rush.footballrush-10304.workers.dev/api/callback`을 등록한다. 이메일 인증에는 Resend에서 검증한 발신 주소와 발송용 API 키가 필요하다. 사용할 제공자에 해당하는 값만 Worker 비밀 변수로 등록한다. 명령 실행 시 운영 Worker가 갱신될 수 있다. 저장소에 키 파일이나 로컬 환경 파일을 추가하지 않는다.

```sh
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put MAIL_FROM
```

앱은 등록된 제공자만 활성화한다. 이메일 코드는 10분, Google 인증 요청은 10분, Google 복귀 증명은 90초 동안 한 번 사용할 수 있다. 연동은 현재 계정에 로그인 수단을 추가하고 복구는 기존 구단으로 세션을 전환한다. 두 구단의 전적을 합산하지 않는다. 계정을 연동하지 않은 채 마지막 세션을 잃으면 구단을 복구할 수 없다. 세션 기한은 30일이고 발급 후 하루가 지난 세션은 재접속할 때 교체한다. 이전 토큰의 유예 시간은 최대 60초다.

## 경기 처리 및 검증

- AI 경기는 마지막에 발급한 경기 ID만 인정한다. 클라이언트가 점수를 제출하므로 조작 가능성이 남는다. 실제 경과 시간, 60Hz 틱, 총 득점 30골 이하, 2시간 종료 기한, 최근 24시간 30경기 제한을 적용하고 온라인 경기와 분리한다. 정규시간 동점이면 골든골까지 진행한다.
- 온라인은 서로 다른 유효 세션 소유자가 참여해야 기록된다. 서버가 결정한 최종 결과를 Durable Object 저장소에 먼저 기록하고 D1 일괄 처리에 성공하면 삭제한다. 오류가 발생하면 알람으로 재시도한다. 재경기마다 새 ID를 발급한다. 중도 이탈과 연습은 집계하지 않는다.
- `results`의 계정 및 경기 ID 조합이 중복 지급을 막는다. 삽입 트리거가 같은 트랜잭션에서 XP, 최고 레벨, 전적을 갱신한다. 지연된 결과는 종료 시각 기준으로 연승을 다시 계산한다. 추후 보상 정의와 수령 내역을 별도로 추가할 때 `accounts.highest`를 소급 지급 기준으로 사용할 수 있다.
- Node 24에서 `node --test tests/backend.test.js`를 실행한다. 실제 마이그레이션과 Worker를 메모리 SQLite로 검증한다. Google과 Resend 응답, WebSocket 전송, Durable Object 저장소는 테스트에서 대체한다. 운영 D1, 이메일 전달, Google 콘솔, 실제 네트워크 검증은 별도로 필요하다.

[Cloudflare D1 마이그레이션](https://developers.cloudflare.com/d1/reference/migrations/) · [Durable Object 알람](https://developers.cloudflare.com/durable-objects/api/alarms/) · [Google OAuth 웹 서버 흐름](https://developers.google.com/identity/protocols/oauth2/web-server)
