import { CATEGORY_LABEL } from '../data/labels';
import type { HistoryEntry, MealTime, Menu, Mode, ModeFilters } from '../types';

const DAY = 24 * 60 * 60 * 1000;

export function currentMealTime(date = new Date()): MealTime {
  const h = date.getHours();
  if (h >= 5 && h < 10) return 'breakfast';
  if (h >= 10 && h < 15) return 'lunch';
  if (h >= 15 && h < 21) return 'dinner';
  return 'late';
}

export interface RecommendContext {
  mode: Mode;
  mealTime: MealTime;
  filters: ModeFilters;
  history: HistoryEntry[];
  favoriteIds: string[];
  excludedIds: string[];
  avoidRecentDays: number;
  /** 바로 직전에 보여준 메뉴 (연속으로 같은 메뉴가 안 나오게) */
  lastShownId?: string;
  now?: number;
}

/** 모드/식사 시간/카테고리/태그/가격/제외 조건을 만족하는 후보 */
export function filterMenus(menus: Menu[], ctx: RecommendContext): Menu[] {
  const { filters } = ctx;
  const excluded = new Set(ctx.excludedIds);
  return menus.filter(
    (m) =>
      m.kind === ctx.mode &&
      !excluded.has(m.id) &&
      (ctx.mode === 'snack' || !m.meals || m.meals.includes(ctx.mealTime)) &&
      m.price <= filters.maxPrice &&
      (filters.categories.length === 0 || filters.categories.includes(m.category)) &&
      filters.tags.every((t) => m.tags.includes(t)),
  );
}

/** 최근 N일 안에 먹은 메뉴 (AI에 넘길 때도 사용) */
export function recentEntries(history: HistoryEntry[], days: number, now = Date.now()): HistoryEntry[] {
  return history.filter((h) => now - h.eatenAt < days * DAY);
}

/**
 * 가중치 랜덤 추천 (AI를 쓸 수 없을 때의 기본 추천).
 * - 최근 N일 내 먹은 메뉴는 제외 (후보가 다 걸러지면 완화)
 * - 즐겨찾기는 가중치 x2
 * - 같은 카테고리를 최근에 먹었으면 가중치를 낮춰 다양하게
 */
export function recommend(menus: Menu[], ctx: RecommendContext): Menu | null {
  const now = ctx.now ?? Date.now();
  const base = filterMenus(menus, ctx);
  if (base.length === 0) return null;

  const recentIds = new Set(recentEntries(ctx.history, ctx.avoidRecentDays, now).map((h) => h.item.id));
  let pool = base.filter((m) => !recentIds.has(m.id));
  if (pool.length === 0) pool = base;
  if (pool.length > 1 && ctx.lastShownId) pool = pool.filter((m) => m.id !== ctx.lastShownId);

  const recentCategories = recentEntries(ctx.history, 2, now).map((h) => h.item.categoryLabel);
  const favSet = new Set(ctx.favoriteIds);

  const weights = pool.map((m) => {
    let w = favSet.has(m.id) ? 2 : 1;
    const sameCat = recentCategories.filter((c) => c === CATEGORY_LABEL[m.category]).length;
    w *= 1 / (1 + sameCat * 0.5);
    return w;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
