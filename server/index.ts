/**
 * 메뉴 AI 추천 API 서버.
 * Claude API 키는 이 서버에만 두고, 미니앱은 이 서버를 호출해요.
 *
 *   ANTHROPIC_API_KEY=... npm run server
 *
 * 환경 변수
 *   PORT             기본 8787
 *   ALLOWED_ORIGINS  쉼표로 구분한 허용 Origin (기본: 모두 허용 — 배포 시 꼭 지정)
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { recommendWithClaude } from './recommend.ts';
import { RecommendRequest } from './schema.ts';

const PORT = Number(process.env.PORT ?? 8787);
const ALLOWED = (process.env.ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const MAX_BODY = 8 * 1024;

// 아주 단순한 IP별 요청 제한: 10분에 20회
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 20;
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

/** 허용되지 않은 Origin이면 false */
function cors(req: IncomingMessage, res: ServerResponse): boolean {
  const origin = req.headers.origin;
  if (ALLOWED.length === 0) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (origin && ALLOWED.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (origin) {
    return false;
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  return true;
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    const buf = chunk as Buffer;
    size += buf.length;
    if (size > MAX_BODY) throw new Error('too large');
    chunks.push(buf);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const server = createServer(async (req, res) => {
  if (!cors(req, res)) return send(res, 403, { error: 'forbidden' });
  if (req.method === 'OPTIONS') return void res.writeHead(204).end();

  const path = req.url?.split('?')[0];
  if (req.method === 'GET' && path === '/health') return send(res, 200, { ok: true });
  if (req.method !== 'POST' || path !== '/api/recommend') return send(res, 404, { error: 'not_found' });

  const forwarded = req.headers['x-forwarded-for'];
  const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') || req.socket.remoteAddress || '';
  if (rateLimited(ip)) return send(res, 429, { error: 'rate_limited' });

  let input: RecommendRequest;
  try {
    input = RecommendRequest.parse(await readJson(req));
  } catch {
    return send(res, 400, { error: 'bad_request' });
  }

  try {
    send(res, 200, await recommendWithClaude(input));
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      send(res, 503, { error: 'busy' });
    } else if (e instanceof Anthropic.APIError) {
      console.error(`[claude] ${e.status}`, e.message);
      send(res, 502, { error: 'upstream' });
    } else {
      console.error('[recommend]', e);
      send(res, 500, { error: 'internal' });
    }
  }
});

server.listen(PORT, () => {
  console.log(`AI 추천 서버: http://localhost:${PORT}`);
  if (ALLOWED.length === 0) console.warn('ALLOWED_ORIGINS가 비어 있어 모든 Origin을 허용해요. 배포 전에 지정해주세요.');
});
