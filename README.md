# 여울세끼 — AI 식사 · 간식 추천 토스 미니앱

React + TypeScript + 앱인토스 SDK(`@apps-in-toss/web-framework`) 미니앱이에요.
AI 추천은 Gemini API를 쓰고, 키를 숨기기 위해 작은 API 서버(`server/`)를 거쳐요.
AI 서버에 연결할 수 없으면 메뉴 JSON으로 랜덤 추천해요.

## 기능
- **식사 / 간식 모드** — 식사 55개(`menus.json`), 간식 37개(`snacks.json`)
- **✨ AI 추천** — 한마디(“비 오는 날”, “당 떨어졌어요”)와 조건, 최근 먹은 것, 찜, 안 먹는 메뉴를 보고 Gemini가 3개를 이유와 함께 추천해요. “다른 걸로” 누르면 방금 나온 메뉴는 빼고 다시 추천해요.
- **🎲 랜덤** — 로컬 JSON에서 가중치 랜덤 (최근 먹은 메뉴 제외, 찜 2배, 같은 카테고리 연속 회피)
- **조건** — 식사 시간, 종류, 느낌 태그, 예산 (모드별로 따로 저장)
- **기록** — 날짜별 먹은 기록, 이번 달 식사/간식 수, 카테고리 통계
- **내 입맛** — 찜, 안 먹는 메뉴, 추천 설정, 초기화

## 구조
```
server/                     AI 추천 API 서버 (Gemini API 호출)
  app.ts                    CORS, 요청 제한, 입력 검증 (웹 표준 Request/Response)
  worker.ts                 Cloudflare Workers 진입점 (배포용)
  index.ts                  Node 단독 서버 (npm run server)
  handler.ts                Node 요청 → app.ts 연결 (Vite 개발 서버와 공용)
  recommend.ts              Gemini 호출 (JSON 스키마 응답)
  schema.ts                 요청/응답 스키마 (zod)
src/
  data/menus.json           식사 메뉴
  data/snacks.json          간식 메뉴
  data/labels.ts            카테고리/태그/예산 라벨, 빠른 질문
  lib/ai.ts                 AI 서버 호출
  lib/recommend.ts          로컬 랜덤 추천
  lib/toss.ts               앱인토스 SDK 래퍼 (Storage, 햅틱, 공유)
  pages/                    추천 / 기록 / 내 입맛
```

## 로컬 실행
```bash
npm install
cp .env.example .env        # GEMINI_API_KEY 입력
npm run dev                 # 앱 + AI 추천 API(/api/recommend) 함께 실행
```
`npm run dev` 하나로 AI까지 동작해요. 키가 없으면 랜덤 추천으로 대신해요.
`npm run server`는 배포용 단독 AI 서버예요 (로컬에서는 안 켜도 돼요).

## 앱 이름
- 화면에 보이는 이름은 **여울세끼**예요 (로고 `public/yeoul_600.png`, 브라우저 제목).
- 앱 아이콘(콘솔 업로드용)은 `brand/yeoul_icon_600.png`예요. `public/` 밖에 둬서 `.ait`에는 안 들어가요.
- 토스 앱 목록에 보이는 이름은 앱인토스 콘솔에서 정해요.
- `apps-in-toss.config.ts`의 `appName: 'woolsbappick'`는 콘솔에 등록한 앱 ID라서 그대로 둬요. 바꾸면 배포가 다른 앱으로 인식돼요.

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
5. `npm run build`로 `woolsbappick.ait` 다시 생성

- 처음 배포할 때 실패하면: Cloudflare 대시보드 → Workers & Pages에서 `workers.dev` 서브도메인을 먼저 정해 주세요.
- 키를 바꾸면 `.env`를 고치고 다시 실행하면 돼요.
- 로그 보기: `npx wrangler tail`
- 허용 Origin 지정: 로그에서 `[origin] ...` 값을 확인한 뒤
  `npm run deploy:worker -- --origins "https://..."` (다시 배포할 때도 매번 붙여 주세요. 빼면 모두 허용으로 돌아가요)
- 무료 플랜: 하루 10만 요청까지. Gemini도 무료 등급이라 분당/일일 한도를 넘으면 앱이 자동으로 랜덤 추천으로 대신해요.
- 로컬에서 Workers 런타임으로 시험해 보기: `npm run dev:worker`

> `Dockerfile`, `deploy/cloud-run.ps1`(`npm run deploy:server`)은 Google Cloud Run에 배포하는 방법이에요 (결제 계정 필요).

### 2. 미니앱 → 앱인토스
`woolsbappick.ait`를 앱인토스 콘솔에 올리거나 `npm run deploy` (먼저 `npx ait token add`).

## AI 설정
- 모델: Gemini `gemini-3.8-flash` (`GEMINI_MODEL`로 변경 가능)
- 응답은 JSON 스키마(`responseJsonSchema`)로 형식을 고정하고, 서버에서 한 번 더 검증해요.
- 프롬프트는 `server/recommend.ts`의 `SYSTEM`에서 고칠 수 있어요.

## 메뉴 추가
`menus.json` / `snacks.json`에 항목을 추가하면 랜덤 추천에 바로 반영돼요.
- 식사 `category`: korean · chinese · japanese · western · snack · asian · fastfood / `tags`: spicy · soup · light · hearty · solo / `meals`: breakfast · lunch · dinner · late
- 간식 `category`: street · dessert · bakery · cafe · convenience · healthy / `tags`: sweet · salty · cold · warm · drink · healthy · filling
- `price`: 1 · 2 · 3 (식사 1만원/2만원 기준, 간식 5천원/1만원 기준)
