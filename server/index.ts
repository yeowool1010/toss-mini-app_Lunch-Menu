/**
 * 메뉴 AI 추천 API 서버 (Node 단독 실행). 실제 배포는 Cloudflare Workers(server/worker.ts)를 써요.
 * Gemini API 키는 이 서버에만 두고, 미니앱은 이 서버를 호출해요.
 * 로컬 개발 때는 npm run dev 하나로 이 API가 같이 떠요 (vite.config.ts).
 *
 *   GEMINI_API_KEY=... npm run server
 *
 * 환경 변수
 *   GEMINI_MODEL            첫 번째로 쓸 모델 (기본 gemini-3.8-flash)
 *   GEMINI_FALLBACK_MODELS  붐빌 때 넘어갈 모델들 (쉼표 구분)
 *   PORT                    기본 8787
 *   ALLOWED_ORIGINS         쉼표로 구분한 허용 Origin (기본: 모두 허용 — 배포 시 꼭 지정)
 */
import { createServer } from 'node:http';
import { allowedOrigins } from './app.ts';
import { handleRequest } from './handler.ts';

const PORT = Number(process.env.PORT ?? 8787);

createServer(handleRequest).listen(PORT, () => {
  if (!process.env.GEMINI_API_KEY) console.warn('GEMINI_API_KEY가 없어요. .env에 넣어주세요.');
  console.log(`AI 추천 서버: http://localhost:${PORT}`);
  if (allowedOrigins(process.env).length === 0) console.warn('ALLOWED_ORIGINS가 비어 있어 모든 Origin을 허용해요. 배포 전에 지정해주세요.');
});
