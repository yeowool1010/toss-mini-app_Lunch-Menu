/**
 * AI 연동(src/lib/ai.ts, server/)이 쓰는 타입이에요.
 * 결말을 AI로 만들 때 이 연동을 그대로 쓰려고 남겨 뒀어요. 게임 타입은 src/game/ 에 있어요.
 */
export type Mode = 'meal' | 'snack';

/** AI 응답을 화면용으로 바꾼 항목 */
export interface RecItem {
  id: string;
  name: string;
  emoji: string;
  kind: Mode;
  categoryLabel: string;
  description: string;
  priceText: string;
  tagLabels: string[];
  /** AI가 붙인 이유 */
  reason?: string;
  source: 'ai' | 'local';
}
