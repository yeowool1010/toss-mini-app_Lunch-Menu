import type { Mode, RecItem } from '../types';

/**
 * AI 추천 서버 주소.
 * - 로컬 개발: 비워두면 /api/recommend → Vite 프록시 → npm run server
 * - 토스 앱 배포: .env.production 에 VITE_AI_API_URL=https://내-서버/api/recommend
 */
const API_URL: string = import.meta.env.VITE_AI_API_URL || '/api/recommend';
const TIMEOUT_MS = 30_000;

export interface AiRequest {
  mode: Mode;
  prompt: string;
  mealTime: string;
  categories: string[];
  tags: string[];
  budget: string;
  recent: string[];
  favorites: string[];
  excluded: string[];
}

interface AiResponseItem {
  name: string;
  emoji: string;
  category: string;
  description: string;
  reason: string;
  price: string;
}

export interface AiResult {
  comment: string;
  items: RecItem[];
}

export class AiError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export async function fetchAiRecommendations(req: AiRequest): Promise<AiResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new AiError(body.error ?? `http_${res.status}`);
    }
    const data = (await res.json()) as { comment?: string; items?: AiResponseItem[] };
    const items = (data.items ?? []).filter((i) => i?.name);
    if (items.length === 0) throw new AiError('empty');
    return {
      comment: data.comment ?? '',
      items: items.map((i) => ({
        id: `ai:${req.mode}:${i.name}`,
        name: i.name,
        emoji: i.emoji || (req.mode === 'meal' ? '🍽️' : '🍪'),
        kind: req.mode,
        categoryLabel: i.category,
        description: i.description,
        priceText: i.price,
        tagLabels: [],
        reason: i.reason,
        source: 'ai' as const,
      })),
    };
  } catch (e) {
    if (e instanceof AiError) throw e;
    throw new AiError(ctrl.signal.aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export function aiErrorMessage(e: unknown): string {
  const code = e instanceof AiError ? e.code : 'unknown';
  switch (code) {
    case 'rate_limited':
      return 'AI 추천을 너무 자주 눌렀어요. 잠시 후 다시 해주세요';
    case 'busy':
      return 'AI가 지금 바빠요. 대신 기본 추천을 보여드릴게요';
    case 'timeout':
      return 'AI 응답이 늦어서 기본 추천을 보여드릴게요';
    case 'upstream':
    case 'internal':
      return 'AI가 지금 답을 못 해서 기본 추천을 보여드릴게요';
    default:
      // network, http_404, http_502(개발 서버 프록시 실패) 등 — AI 서버 자체에 닿지 못함
      return 'AI 서버에 연결하지 못해서 기본 추천을 보여드릴게요';
  }
}
