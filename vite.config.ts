import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * 로컬 개발 때 AI 추천 API(/api/recommend)를 Vite 개발 서버에 같이 붙여요.
 * → npm run dev 하나만 켜면 AI 추천까지 동작해요. (배포 때는 npm run server 를 따로 띄워요)
 */
function aiApiDevPlugin(): Plugin {
  return {
    name: 'ai-api-dev',
    apply: 'serve',
    async configureServer(server) {
      // .env 의 GEMINI_API_KEY 등을 서버 코드가 읽을 수 있게 넣어줘요. (VITE_ 접두사가 없어 앱 번들에는 안 들어가요)
      const env = loadEnv(server.config.mode, server.config.root, '');
      for (const [k, v] of Object.entries(env)) process.env[k] ??= v;

      const { handleRequest } = await import('./server/handler.ts');
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        void handleRequest(req, res);
      });

      const key = process.env.GEMINI_API_KEY;
      server.config.logger.info(
        key ? '  ✨ AI 추천 API: /api/recommend (Gemini)' : '  ⚠ GEMINI_API_KEY가 .env에 없어서 AI 추천 대신 랜덤 추천이 나와요',
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), aiApiDevPlugin()],
});
