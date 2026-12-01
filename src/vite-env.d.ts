/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** AI 추천 서버 주소 (예: https://api.example.com/api/recommend) */
  readonly VITE_AI_API_URL?: string;
}
