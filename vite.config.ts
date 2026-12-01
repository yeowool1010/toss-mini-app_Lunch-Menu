import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// 로컬 개발 시 /api 요청은 AI 추천 서버(npm run server)로 넘겨요.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
