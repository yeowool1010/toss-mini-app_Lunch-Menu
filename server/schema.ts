import { z } from 'zod';

/** 앱 → 서버 요청 */
export const RecommendRequest = z.object({
  mode: z.enum(['meal', 'snack']),
  /** 사용자가 직접 적은 상황/기분 (선택) */
  prompt: z.string().max(200).default(''),
  /** 아침/점심/저녁/야식 */
  mealTime: z.string().max(10),
  categories: z.array(z.string().max(20)).max(15).default([]),
  tags: z.array(z.string().max(20)).max(15).default([]),
  budget: z.string().max(20),
  recent: z.array(z.string().max(40)).max(20).default([]),
  favorites: z.array(z.string().max(40)).max(20).default([]),
  excluded: z.array(z.string().max(40)).max(40).default([]),
});
export type RecommendRequest = z.infer<typeof RecommendRequest>;

/** Claude가 돌려줄 결과 (structured output) */
export const RecommendResult = z.object({
  comment: z.string().describe('추천 전체에 대한 한 줄 코멘트, 해요체, 40자 이내'),
  items: z
    .array(
      z.object({
        name: z.string().describe('메뉴 이름 (한국어, 짧게)'),
        emoji: z.string().describe('메뉴를 나타내는 이모지 1개'),
        category: z.string().describe('분류 (예: 한식, 중식, 디저트, 편의점)'),
        description: z.string().describe('메뉴 한 줄 소개, 30자 이내'),
        reason: z.string().describe('지금 이 사용자에게 추천하는 이유, 해요체, 50자 이내'),
        price: z.string().describe('예상 가격대 (예: 1만원 이하)'),
      }),
    )
    .describe('추천 메뉴 3개, 가장 추천하는 순서대로'),
});
export type RecommendResult = z.infer<typeof RecommendResult>;
