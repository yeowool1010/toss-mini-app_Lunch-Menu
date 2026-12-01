import type { Category, MealTime, Mode, PriceLevel, Tag } from '../types';

export const MODE_LABEL: Record<Mode, string> = { meal: '식사', snack: '간식' };
export const MODE_EMOJI: Record<Mode, string> = { meal: '🍚', snack: '🍩' };

export const CATEGORY_LABEL: Record<Category, string> = {
  korean: '한식',
  chinese: '중식',
  japanese: '일식',
  western: '양식',
  snack: '분식',
  asian: '아시안',
  fastfood: '패스트푸드',
  street: '길거리',
  dessert: '디저트',
  bakery: '베이커리',
  cafe: '카페 음료',
  convenience: '편의점',
  healthy: '건강 간식',
};

export const CATEGORIES_BY_MODE: Record<Mode, Category[]> = {
  meal: ['korean', 'chinese', 'japanese', 'western', 'snack', 'asian', 'fastfood'],
  snack: ['street', 'dessert', 'bakery', 'cafe', 'convenience', 'healthy'],
};

export const MEAL_LABEL: Record<MealTime, string> = {
  breakfast: '아침',
  lunch: '점심',
  dinner: '저녁',
  late: '야식',
};
export const MEALS = Object.keys(MEAL_LABEL) as MealTime[];

export const TAG_LABEL: Record<Tag, string> = {
  spicy: '🌶️ 매콤',
  soup: '🍲 국물',
  light: '🥗 가볍게',
  hearty: '💪 든든하게',
  solo: '🙋 혼밥',
  sweet: '🍯 달달',
  salty: '🧂 짭짤',
  cold: '🧊 시원',
  warm: '♨️ 따끈',
  drink: '🥤 음료',
  healthy: '🌿 건강',
  filling: '🍙 출출할 때',
};

export const TAGS_BY_MODE: Record<Mode, Tag[]> = {
  meal: ['spicy', 'soup', 'light', 'hearty', 'solo'],
  snack: ['sweet', 'salty', 'cold', 'warm', 'drink', 'healthy', 'filling'],
};

export const PRICES: PriceLevel[] = [1, 2, 3];

/** 필터 칩에 쓰는 "최대 예산" 라벨 */
export function budgetLabel(price: PriceLevel, mode: Mode): string {
  if (price === 3) return '상관없음';
  if (mode === 'snack') return price === 1 ? '~5천원' : '~1만원';
  return price === 1 ? '~1만원' : '~2만원';
}

/** 메뉴 카드에 쓰는 가격대 */
export function priceText(price: PriceLevel, mode: Mode): string {
  if (mode === 'snack') return price === 1 ? '5천원 이하' : price === 2 ? '5천~1만원' : '1만원 이상';
  return price === 1 ? '1만원 이하' : price === 2 ? '1~2만원' : '2만원 이상';
}

/** 시간대에 맞춘 빠른 질문 예시 */
export const QUICK_PROMPTS: Record<Mode, string[]> = {
  meal: ['비 오는 날 생각나는 거', '해장이 필요해요', '다이어트 중이에요', '스트레스 풀리는 매운 거', '10분 안에 먹을 수 있는 거'],
  snack: ['당 떨어졌어요', '오후 3시 졸릴 때', '야식 말고 가벼운 거', '친구랑 나눠 먹을 거', '다이어트 중 간식'],
};
