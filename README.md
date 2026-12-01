# 냠픽 — AI 식사 · 간식 추천 토스 미니앱

React + TypeScript + 앱인토스 SDK(`@apps-in-toss/web-framework`) 미니앱이에요.
AI 추천은 Claude API를 쓰고, 키를 숨기기 위해 작은 API 서버(`server/`)를 거쳐요.
AI 서버에 연결할 수 없으면 메뉴 JSON으로 랜덤 추천해요.

## 기능
- **식사 / 간식 모드** — 식사 55개(`menus.json`), 간식 37개(`snacks.json`)
- **✨ AI 추천** — 한마디(“비 오는 날”, “당 떨어졌어요”)와 조건, 최근 먹은 것, 찜, 안 먹는 메뉴를 보고 Claude가 3개를 이유와 함께 추천해요. “다른 걸로” 누르면 방금 나온 메뉴는 빼고 다시 추천해요.
- **🎲 랜덤** — 로컬 JSON에서 가중치 랜덤 (최근 먹은 메뉴 제외, 찜 2배, 같은 카테고리 연속 회피)
- **조건** — 식사 시간, 종류, 느낌 태그, 예산 (모드별로 따로 저장)
- **기록** — 날짜별 먹은 기록, 이번 달 식사/간식 수, 카테고리 통계
- **내 입맛** — 찜, 안 먹는 메뉴, 추천 설정, 초기화

## 구조
```
server/                     AI 추천 API 서버 (Node, Claude API 호출)
  index.ts                  HTTP 서버, CORS, 요청 제한, 입력 검증
  recommend.ts              Claude 호출 (structured output)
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
cp .env.example .env        # ANTHROPIC_API_KEY 입력
npm run server              # AI 서버 → http://localhost:8787
npm run dev                 # 앱 → /api 요청은 AI 서버로 프록시
```
AI 서버를 안 켜도 앱은 동작하고, 랜덤 추천으로 대신해요.

## 배포
1. **AI 서버**: `server/`를 Node 22.18+ 환경(Render, Fly.io, Railway, Cloud Run 등)에 띄우고 환경 변수를 설정해요.
   - `ANTHROPIC_API_KEY` — 서버에만 두세요. 앱 번들에 넣으면 안 돼요.
   - `ALLOWED_ORIGINS` — 미니앱 Origin만 허용하도록 지정해요.
   - 기본으로 IP당 10분에 20회까지만 받아요 (`server/index.ts`).
2. **미니앱**: `.env.production`에 `VITE_AI_API_URL=https://<서버>/api/recommend`를 넣고
   ```bash
   npm run build              # vite build + ait build → lunch-menu.ait
   npm run deploy             # ait deploy (먼저 npx ait token add)
   ```

## AI 설정
- 모델: `claude-opus-5-5`, `effort: low` (짧은 추천이라 속도 우선)
- 응답은 JSON 스키마로 고정(structured output)해서 파싱 실패가 없어요.
- 서버 측 fallback(`fallbacks: "default"`)을 켜 두었어요. 드물게 안전 분류기가 요청을 거절하면 다른 모델로 자동 재시도해요.
- 프롬프트는 `server/recommend.ts`의 `SYSTEM`에서 고칠 수 있어요.

## 메뉴 추가
`menus.json` / `snacks.json`에 항목을 추가하면 랜덤 추천에 바로 반영돼요.
- 식사 `category`: korean · chinese · japanese · western · snack · asian · fastfood / `tags`: spicy · soup · light · hearty · solo / `meals`: breakfast · lunch · dinner · late
- 간식 `category`: street · dessert · bakery · cafe · convenience · healthy / `tags`: sweet · salty · cold · warm · drink · healthy · filling
- `price`: 1 · 2 · 3 (식사 1만원/2만원 기준, 간식 5천원/1만원 기준)
