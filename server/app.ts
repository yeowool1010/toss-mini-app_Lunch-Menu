/**
 * AI 추천 API — CORS, 요청 제한, 입력 검증, Gemini 호출.
 * 웹 표준 Request/Response 로 작성해서 Cloudflare Workers(server/worker.ts)와
 * Node(server/handler.ts — 로컬 개발, 단독 서버)가 같은 코드를 써요.
 */
import { ApiError } from '@google/genai';
import { recommendWithAi, type AiEnv } from './recommend.ts';
import { RecommendRequest } from './schema.ts';

export interface ApiEnv extends AiEnv {
  /** 쉼표로 구분한 허용 Origin. 비우면 모두 허용 */
  ALLOWED_ORIGINS?: string;
}

const MAX_BODY = 8 * 1024;

// 아주 단순한 IP별 요청 제한: 10분에 20회.
// Workers 에서는 인스턴스(지역)마다 따로 세서 대략적인 제한이에요. 남용 방지용 1차 방어선이에요.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 20;
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5_000) {
    for (const [k, v] of hits) if (now - v[v.length - 1] >= WINDOW_MS) hits.delete(k);
  }
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

export function allowedOrigins(env: ApiEnv): string[] {
  return (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 처음 보는 Origin은 로그로 남겨요 — ALLOWED_ORIGINS 에 넣을 값을 확인할 때 써요. */
const seenOrigins = new Set<string>();

/** 허용되지 않은 Origin이면 null, 아니면 붙일 CORS 헤더 */
function corsHeaders(origin: string | null, env: ApiEnv): Record<string, string> | null {
  if (origin && !seenOrigins.has(origin) && seenOrigins.size < 100) {
    seenOrigins.add(origin);
    console.log(`[origin] ${origin}`);
  }
  const base = { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
  const allowed = allowedOrigins(env);
  if (allowed.length === 0) return { ...base, 'Access-Control-Allow-Origin': '*' };
  if (origin && allowed.includes(origin)) return { ...base, 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
  if (origin) return null;
  return base; // Origin 없는 요청(서버 상태 확인 등)
}

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) throw new Error('too large');
  return JSON.parse(text);
}

/** AI 추천 API 요청 처리. ip 는 요청 제한에 써요. */
export async function handleApi(request: Request, env: ApiEnv, ip: string): Promise<Response> {
  const cors = corsHeaders(request.headers.get('Origin'), env);
  if (!cors) return json(403, { error: 'forbidden' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

  const path = new URL(request.url).pathname;
  if (request.method === 'GET' && path === '/health') return json(200, { ok: true }, cors);
  if (request.method !== 'POST' || path !== '/api/recommend') return json(404, { error: 'not_found' }, cors);

  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return json(400, { error: 'bad_request' }, cors);
  if (rateLimited(ip)) return json(429, { error: 'rate_limited' }, cors);

  let input: RecommendRequest;
  try {
    input = RecommendRequest.parse(await readJson(request));
  } catch {
    return json(400, { error: 'bad_request' }, cors);
  }

  try {
    return json(200, await recommendWithAi(input, env), cors);
  } catch (e) {
    if (e instanceof ApiError && e.status === 429) return json(503, { error: 'busy' }, cors);
    if (e instanceof ApiError) {
      console.error(`[gemini] ${e.status}`, e.message);
      return json(502, { error: 'upstream' }, cors);
    }
    console.error('[recommend]', e);
    return json(500, { error: 'internal' }, cors);
  }
}
