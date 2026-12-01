export type Mode = 'meal' | 'snack';

export type MealCategory = 'korean' | 'chinese' | 'japanese' | 'western' | 'snack' | 'asian' | 'fastfood';
export type SnackCategory = 'street' | 'dessert' | 'bakery' | 'cafe' | 'convenience' | 'healthy';
export type Category = MealCategory | SnackCategory;

export type MealTime = 'breakfast' | 'lunch' | 'dinner' | 'late';

export type MealTag = 'spicy' | 'soup' | 'light' | 'hearty' | 'solo';
export type SnackTag = 'sweet' | 'salty' | 'cold' | 'warm' | 'drink' | 'healthy' | 'filling';
export type Tag = MealTag | SnackTag;

/** 식사: 1만원 이하 / 1~2만원 / 2만원 이상, 간식: 5천원 이하 / 5천~1만원 / 1만원 이상 */
export type PriceLevel = 1 | 2 | 3;

/** menus.json / snacks.json 항목 */
export interface Menu {
  id: string;
  name: string;
  emoji: string;
  kind: Mode;
  category: Category;
  price: PriceLevel;
  /** 식사만 해당 */
  meals?: MealTime[];
  tags: Tag[];
  description: string;
}

export interface ModeFilters {
  categories: Category[];
  tags: Tag[];
  maxPrice: PriceLevel;
}

/** 화면에 보여주는 추천 결과 (로컬 JSON 또는 AI) */
export interface RecItem {
  id: string;
  name: string;
  emoji: string;
  kind: Mode;
  categoryLabel: string;
  description: string;
  priceText: string;
  tagLabels: string[];
  /** AI가 추천한 이유 */
  reason?: string;
  source: 'ai' | 'local';
}

/** 저장소에 남기는 최소 정보 */
export type Snapshot = Pick<RecItem, 'id' | 'name' | 'emoji' | 'kind' | 'categoryLabel'>;

export interface HistoryEntry {
  item: Snapshot;
  /** epoch ms */
  eatenAt: number;
}

export interface Settings {
  /** 최근 N일 안에 먹은 메뉴는 추천에서 제외 */
  avoidRecentDays: number;
}
