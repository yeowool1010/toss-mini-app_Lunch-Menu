/**
 * Cloudflare Workers 진입점 (npm run deploy:worker 로 배포).
 * GEMINI_API_KEY 는 Workers secret 으로, 나머지 설정은 wrangler.jsonc 의 vars 로 들어와요.
 */
import { handleApi, type ApiEnv } from './app.ts';

export default {
  async fetch(request: Request, env: ApiEnv): Promise<Response> {
    const ip = request.headers.get('CF-Connecting-IP') ?? '';
    return handleApi(request, env, ip);
  },
};
