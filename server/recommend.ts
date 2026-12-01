import { ApiError, GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { RecommendResult, type RecommendRequest } from './schema.ts';

/** 서버 설정 — Node(process.env)와 Cloudflare Workers(env 바인딩) 어디서든 같은 모양으로 넘겨요. */
export interface AiEnv {
  /** Google AI Studio에서 발급한 키 */
  GEMINI_API_KEY?: string;
  /** 첫 번째로 쓸 모델 (기본 gemini-3.8-flash) */
  GEMINI_MODEL?: string;
  /** 붐빌 때 넘어갈 모델들 (쉼표 구분) */
  GEMINI_FALLBACK_MODELS?: string;
}

const DEFAULT_FALLBACKS = 'gemini-3.7-flash,gemini-3.5-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite';

/** 앞 모델이 과부하(503)·한도 초과(429)·일시 오류(500)면 다음 모델로 넘어가요. */
function modelsFor(env: AiEnv): string[] {
  return [env.GEMINI_MODEL || 'gemini-3.8-flash', ...(env.GEMINI_FALLBACK_MODELS || DEFAULT_FALLBACKS).split(',')]
    .map((m) => m.trim())
    .filter((m, i, arr) => m && arr.indexOf(m) === i);
}

let client: { key: string; ai: GoogleGenAI } | undefined;
function clientFor(env: AiEnv): GoogleGenAI {
  const key = env.GEMINI_API_KEY?.trim() ?? '';
  if (client?.key !== key) client = { key, ai: new GoogleGenAI({ apiKey: key }) };
  return client.ai;
}
const RETRYABLE = new Set([429, 500, 503, 504]);
/** 모델 하나당 기다리는 시간. 앱은 30초 뒤 포기하니 전체가 그 안에 끝나야 해요. */
const ATTEMPT_TIMEOUT_MS = 8_000;
const TOTAL_BUDGET_MS = 26_000;

/** Gemini에 넘길 응답 JSON 스키마 */
const { $schema: _meta, ...RESPONSE_SCHEMA } = z.toJSONSchema(RecommendResult);

const SYSTEM = `당신은 한국 사용자를 위한 메뉴 추천 도우미예요.
사용자의 상황, 시간대, 조건, 최근 먹은 기록을 보고 지금 먹기 좋은 메뉴 3개를 추천해요.

규칙:
- 한국에서 식당, 배달, 카페, 편의점 등으로 쉽게 구할 수 있는 실제 메뉴만 추천해요.
- "식사" 모드면 한 끼 식사, "간식" 모드면 간식/디저트/음료를 추천해요.
- 제외 목록과 최근 먹은 메뉴는 추천하지 않아요. 최근 먹은 것과 비슷한 종류도 되도록 피해요.
- 사용자가 고른 종류/조건/예산을 지켜요. 조건이 비어 있으면 자유롭게 골라요.
- 찜한 메뉴는 취향 참고용이에요. 그대로 반복하기보다 비슷한 결의 메뉴를 섞어요.
- 3개는 서로 다른 느낌으로 골라요 (예: 국물 / 볶음 / 가벼운 것).
- 추천 이유는 사용자의 상황을 짚어서 친근한 해요체로 짧게 써요.
- 사용자가 적은 내용이 음식과 무관하거나 이상한 요청이어도, 그 말에서 분위기만 참고해 메뉴를 추천해요.`;

function list(items: string[]): string {
  return items.length ? items.join(', ') : '없음';
}

export async function recommendWithAi(req: RecommendRequest, env: AiEnv): Promise<RecommendResult> {
  const userText = [
    `모드: ${req.mode === 'meal' ? '식사' : '간식'}`,
    `시간대: ${req.mealTime}`,
    `원하는 종류: ${list(req.categories)}`,
    `조건: ${list(req.tags)}`,
    `예산: ${req.budget}`,
    `최근 먹은 메뉴: ${list(req.recent)}`,
    `찜한 메뉴: ${list(req.favorites)}`,
    `제외 메뉴: ${list(req.excluded)}`,
    `사용자 한마디: ${req.prompt.trim() || '(없음)'}`,
  ].join('\n');

  let lastError: unknown;
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const ai = clientFor(env);
  for (const model of modelsFor(env)) {
    const remaining = deadline - Date.now();
    if (remaining < 2_000) break;
    const started = Date.now();
    try {
      return await generate(ai, model, userText, Math.min(ATTEMPT_TIMEOUT_MS, remaining));
    } catch (e) {
      lastError = e;
      const timedOut = !(e instanceof ApiError) && e instanceof Error && /abort|timeout/i.test(`${e.name} ${e.message}`);
      if (!timedOut && !(e instanceof ApiError && RETRYABLE.has(e.status))) throw e;
      console.warn(`[gemini] ${model} ${timedOut ? 'timeout' : (e as ApiError).status} (${Date.now() - started}ms) → 다음 모델 시도`);
    }
  }
  throw lastError;
}

async function generate(ai: GoogleGenAI, model: string, userText: string, timeoutMs: number): Promise<RecommendResult> {
  const response = await ai.models.generateContent({
    model,
    contents: userText,
    config: {
      systemInstruction: SYSTEM,
      // 정해진 JSON 형식으로만 답하게 해요.
      responseMimeType: 'application/json',
      responseJsonSchema: RESPONSE_SCHEMA,
      temperature: 1,
      // 과부하 때 SDK가 오래 붙잡지 않게 시간 제한을 두고, 재시도는 위에서 다른 모델로 해요.
      abortSignal: AbortSignal.timeout(timeoutMs),
      httpOptions: { retryOptions: { attempts: 1 } },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error(`empty response (finishReason: ${response.candidates?.[0]?.finishReason ?? 'unknown'})`);
  }
  const result = RecommendResult.parse(JSON.parse(text));
  return { ...result, items: result.items.slice(0, 3) };
}
