import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { RecommendResult, type RecommendRequest } from './schema.ts';

// ANTHROPIC_API_KEY 환경 변수에서 키를 읽어요.
const client = new Anthropic();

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

export async function recommendWithClaude(req: RecommendRequest): Promise<RecommendResult> {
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

  const response = await client.beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    // 짧은 추천이라 effort를 낮춰 응답 속도를 우선해요.
    output_config: { effort: 'low', format: betaZodOutputFormat(RecommendResult) },
    // 안전 분류기가 거절하면 서버에서 다른 모델로 자동 재시도해요.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    messages: [{ role: 'user', content: userText }],
  });

  if (response.stop_reason === 'refusal' || !response.parsed_output) {
    throw new Error(`no recommendation (stop_reason: ${response.stop_reason})`);
  }
  return { ...response.parsed_output, items: response.parsed_output.items.slice(0, 3) };
}
