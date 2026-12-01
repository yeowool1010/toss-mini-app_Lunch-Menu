import { CATEGORY_LABEL, TAG_LABEL, priceText } from './labels';
import type { Menu, RecItem, Snapshot } from '../types';
import meals from './menus.json';
import snacks from './snacks.json';

export const MENUS: Menu[] = [
  ...(meals as Omit<Menu, 'kind'>[]).map((m) => ({ ...m, kind: 'meal' as const })),
  ...(snacks as Omit<Menu, 'kind'>[]).map((m) => ({ ...m, kind: 'snack' as const })),
];
export const MENU_BY_ID = new Map(MENUS.map((m) => [m.id, m]));

export function toRecItem(m: Menu): RecItem {
  return {
    id: m.id,
    name: m.name,
    emoji: m.emoji,
    kind: m.kind,
    categoryLabel: CATEGORY_LABEL[m.category],
    description: m.description,
    priceText: priceText(m.price, m.kind),
    tagLabels: m.tags.map((t) => TAG_LABEL[t]),
    source: 'local',
  };
}

export function toSnapshot(r: Pick<RecItem, 'id' | 'name' | 'emoji' | 'kind' | 'categoryLabel'>): Snapshot {
  return { id: r.id, name: r.name, emoji: r.emoji, kind: r.kind, categoryLabel: r.categoryLabel };
}

/** v1 저장 형식(메뉴 id 문자열)을 Snapshot으로 바꿔요. */
export function snapshotFromLegacy(v: unknown): Snapshot | null {
  if (typeof v === 'string') {
    const m = MENU_BY_ID.get(v);
    return m ? toSnapshot(toRecItem(m)) : null;
  }
  if (v && typeof v === 'object' && 'id' in v && 'name' in v) return v as Snapshot;
  return null;
}
