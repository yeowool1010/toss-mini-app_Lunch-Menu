# 엄빠 강화소 — B급 감성 육아 강화 토스 미니앱

React + TypeScript + 앱인토스 SDK(`@apps-in-toss/web-framework`) 미니앱이에요.
검 강화하기처럼 **엄빠를 +0 응애 초보에서 +20 전설의 육아신까지 강화**하는 게임이에요.
AI 연동(Gemini, `server/` + `src/lib/ai.ts`)은 결말을 AI로 만들 때 쓰려고 그대로 남겨 뒀어요.

## 게임
아이를 낳아서 **만 20살까지** 키우는 B급 육아 시뮬레이션이에요. 메인의 **+N = 아이 만 나이**, 가운데 카드는 그 나이의 엄빠 칭호예요 (`src/game/stages.ts`, 0~20살 21개).

- **아기 탄생** — 화면을 탭하면 기질 11종 중 하나가 랜덤 (`src/game/babies.ts`). 기질은 수면·밤잠 시작 시기·새벽 깸에 영향.
- **강화하기 = 그 나이의 육아 노동** — 누를 때마다 시간이 흐르고, 클수록 빨리 흘러요 (`STAGE_INFO.days`).
  | 시기 | 한 번에 | 강화 버튼 예 | 아이가 없는 틈 |
  |---|---|---|---|
  | 신생아 0~3개월 | 2일 | 수유·트림·기저귀 후 재우기 | 쪽잠 (수유텀 4시간) |
  | 영아 4~11개월 | 5일 | 이유식 먹이기, 목욕시키기 | 낮잠 2~3회 + 밤잠 |
  | 걸음마 1~2살 | 10일 | 유아식, 놀이터 출동 | 낮잠 1~2회 + 밤잠 |
  | 유아 3~6살 | 20일 | 등원 전쟁, 씻기기 | 낮잠 0~1회(거부 50%) + 밤잠 |
  | 초등 7~12살 | 45일 | 받아쓰기, 숙제 도와주기 | 학교 간 사이 + 밤잠 9~10시간 |
  | 중등 13~15살 | 60일 | 학원비 결제, 사춘기 대화 시도 | 학교·학원 간 사이 + 밤잠 8~9시간 |
  | 고등 16~18살 | 60일 | 새벽 도시락, 독서실 픽업 | 야자 간 사이 + 밤잠 6~7시간 |
  | 성인 19~20살 | 60일 | 운전 연수, 용돈 협상 | 알바·학교 간 사이 |
- **밤잠 = 통잠** — 신생아는 밤잠 없이 쪽잠. 밤잠은 순한 천사·감자 60일, 보통 100일, 올빼미·알람시계는 돌 지나서 시작. 시작되면 저녁마다 통잠, 아주 가끔 새벽에 깸.
- **틈** — 아이가 자거나 학교 간 사이, 딱 하나만: 나도 자기 / 씻기(15분↑) / 밥 먹기(10분↑). 안 쓰고 강화하면 틈은 사라져요.
- **엄빠 상태(잠·밥·씻기)** — 시간이 흐르면 떨어져요. 바닥나면 강화할 때 **멘탈 붕괴**(그 틈이 날아감).
- **100일 전 현실** — 해 뜨면 못 자고 새벽엔 수유하느라 못 자요. 씻기 70%, 먹기 60% 확률로 끊겨요. (통잠 밤은 예외)
- **생일** — 나이를 먹으면 "+N살!!" 도장과 새 칭호. 7살 초등 입학, 13살 중학교, 16살 고등학교, 19살 성인.
- **20살 결말** — 전설의 육아신 → 다음 아기 낳기(새 기질로 2회차).
- **도감** — 0~20살 칭호(키워 본 최고 나이까지 해금), 육아 통계, 초기화.

## 구조
```
server/                     AI API 서버 (Gemini 호출) — 결말 AI용으로 남겨 둠
  app.ts                    CORS, 요청 제한, 입력 검증 (웹 표준 Request/Response)
  worker.ts                 Cloudflare Workers 진입점 (배포용)
  index.ts                  Node 단독 서버 (npm run server)
  handler.ts                Node 요청 → app.ts 연결 (Vite 개발 서버와 공용)
  recommend.ts              Gemini 호출 (JSON 스키마 응답, 프롬프트 SYSTEM)
  schema.ts                 요청/응답 스키마 (zod)
src/
  game/stages.ts            강화 단계 21개 (이모지, 칭호, 설명, 스펙)
  game/babies.ts            아기 기질 (효과, 대사, 뽑힐 확률)
  game/rules.ts             확률, 아기 수면·엄빠 상태 시뮬레이션, 대사, 저장 형식
  pages/BirthPage.tsx       아기 탄생 + 기질 뽑기
  pages/ForgePage.tsx       강화소 (아이·엄빠 상태, 강화=육아 노동, 틈 사용, 생일·멘붕·결말 팝업)
  pages/DexPage.tsx         도감 + 통계 + 초기화
  lib/ai.ts                 AI 서버 호출 (결말 연동용)
  lib/toss.ts               앱인토스 SDK 래퍼 (Storage, 햅틱, 공유)
```

## 로컬 실행
```bash
npm install
cp .env.example .env        # GEMINI_API_KEY 입력 (AI 결말 작업할 때)
npm run dev
```

## 앱 이름
- 화면에 보이는 이름은 **엄빠 강화소**예요 (타이틀, 브라우저 제목).
- 토스 앱 목록에 보이는 이름은 앱인토스 콘솔에서 정해요.
- `.ait` 파일 이름은 `apps-in-toss.config.ts`의 `appName`(`parenting`)을 따라가요. 콘솔에 등록한 앱 ID와 같아야 해요.

## 배포
### 1. AI 서버 → Cloudflare Workers (무료, 카드 등록 불필요)
준비: [Cloudflare 계정](https://dash.cloudflare.com/sign-up) (무료). `.env`에 `GEMINI_API_KEY`가 있어야 해요.

```bash
npm run deploy:worker
```
`deploy/worker.ts`가 순서대로 처리해요.
1. Cloudflare 로그인 확인 (처음엔 브라우저가 열려요)
2. `server/worker.ts`를 Workers 서비스 `yeoul-ai`로 배포
3. `.env`의 `GEMINI_API_KEY`를 **Workers secret**에 저장 (코드·앱 번들에는 안 들어가요)
4. `/health` 확인 후 주소를 `.env.production`의 `VITE_AI_API_URL`에 기록
5. `npm run build`로 `parenting.ait` 다시 생성

- 처음 배포할 때 실패하면: Cloudflare 대시보드 → Workers & Pages에서 `workers.dev` 서브도메인을 먼저 정해 주세요.
- 키를 바꾸면 `.env`를 고치고 다시 실행하면 돼요.
- 로그 보기: `npx wrangler tail`
- 허용 Origin 지정: 로그에서 `[origin] ...` 값을 확인한 뒤
  `npm run deploy:worker -- --origins "https://..."` (다시 배포할 때도 매번 붙여 주세요. 빼면 모두 허용으로 돌아가요)
- 무료 플랜: 하루 10만 요청까지. Gemini도 무료 등급이라 분당/일일 한도를 넘으면 앱이 자동으로 랜덤 추천으로 대신해요.
- 로컬에서 Workers 런타임으로 시험해 보기: `npm run dev:worker`

> `Dockerfile`, `deploy/cloud-run.ps1`(`npm run deploy:server`)은 Google Cloud Run에 배포하는 방법이에요 (결제 계정 필요).

### 2. 미니앱 → 앱인토스
`parenting.ait`를 앱인토스 콘솔에 올리거나 `npm run deploy` (먼저 `npx ait token add`).

## AI 설정
- 모델: Gemini `gemini-3.8-flash` (`GEMINI_MODEL`로 변경 가능)
- 응답은 JSON 스키마(`responseJsonSchema`)로 형식을 고정하고, 서버에서 한 번 더 검증해요.
- 프롬프트는 `server/recommend.ts`의 `SYSTEM`, 응답 형식은 `server/schema.ts`에서 고쳐요. 지금은 식사 추천용 그대로예요.
- 결말 화면은 `src/pages/ForgePage.tsx`의 `modal?.kind === 'ending'` 부분이에요.

## 밸런스 조정
- 나이별 칭호·설명: `src/game/stages.ts` (낙서는 `doodle` 번호 → `src/components/Doodle.tsx`)
- 시기별 속도·수면·틈: `rules.ts`의 `STAGE_INFO`, 육아 노동 `LABOR`, 대사 `GENERIC_EVENTS` 등
- 기질 수치: `src/game/babies.ts`
- 엄빠 상태 감소 `decay`, 회복·100일 전 실패율 `selfCare`, 멘붕 확률 `breakChance`
