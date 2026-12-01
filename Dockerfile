# 여울세끼 AI 추천 서버 (Cloud Run 배포용)
# 미니앱 화면(src/)은 .ait로 따로 배포하고, 이 이미지에는 server/ 만 들어가요.
FROM node:22-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY server ./server

# Cloud Run이 PORT 환경 변수를 넣어줘요 (server/index.ts가 읽음)
CMD ["node", "server/index.ts"]
