import { useState } from 'react';
import { CATEGORIES_BY_MODE, CATEGORY_LABEL, MEALS, MEAL_LABEL, PRICES, TAGS_BY_MODE, TAG_LABEL, budgetLabel } from '../data/labels';
import { haptic } from '../lib/toss';
import type { MealTime, Mode, ModeFilters } from '../types';
import { Chip } from './Chip';

interface Props {
  mode: Mode;
  mealTime: MealTime;
  filters: ModeFilters;
  onMealTimeChange: (m: MealTime) => void;
  onChange: (f: ModeFilters) => void;
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function summarize(mode: Mode, mealTime: MealTime, f: ModeFilters): string {
  const parts: string[] = [];
  if (mode === 'meal') parts.push(MEAL_LABEL[mealTime]);
  parts.push(f.categories.length ? f.categories.map((c) => CATEGORY_LABEL[c]).join('·') : '아무거나');
  for (const t of f.tags) parts.push(TAG_LABEL[t].split(' ')[1]);
  if (f.maxPrice !== 3) parts.push(budgetLabel(f.maxPrice, mode));
  return parts.join(', ');
}

export function ConditionPanel({ mode, mealTime, filters, onMealTimeChange, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<ModeFilters>) => {
    haptic('tickWeak');
    onChange({ ...filters, ...patch });
  };

  return (
    <section className={`cond${open ? ' cond--open' : ''}`}>
      <button type="button" className="cond__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="cond__label">조건</span>
        <span className="cond__summary">{summarize(mode, mealTime, filters)}</span>
        <span className="cond__arrow" aria-hidden>
          {open ? '▴' : '▾'}
        </span>
      </button>

      {open && (
        <div className="cond__body">
          {mode === 'meal' && (
            <>
              <h3 className="cond__title">언제</h3>
              <div className="chips">
                {MEALS.map((m) => (
                  <Chip
                    key={m}
                    label={MEAL_LABEL[m]}
                    selected={mealTime === m}
                    onClick={() => {
                      haptic('tickWeak');
                      onMealTimeChange(m);
                    }}
                  />
                ))}
              </div>
            </>
          )}

          <h3 className="cond__title">종류</h3>
          <div className="chips">
            <Chip label="아무거나" selected={filters.categories.length === 0} onClick={() => set({ categories: [] })} />
            {CATEGORIES_BY_MODE[mode].map((c) => (
              <Chip
                key={c}
                label={CATEGORY_LABEL[c]}
                selected={filters.categories.includes(c)}
                onClick={() => set({ categories: toggle(filters.categories, c) })}
              />
            ))}
          </div>

          <h3 className="cond__title">이런 느낌</h3>
          <div className="chips">
            {TAGS_BY_MODE[mode].map((t) => (
              <Chip key={t} label={TAG_LABEL[t]} selected={filters.tags.includes(t)} onClick={() => set({ tags: toggle(filters.tags, t) })} />
            ))}
          </div>

          <h3 className="cond__title">예산</h3>
          <div className="chips">
            {PRICES.map((p) => (
              <Chip key={p} label={budgetLabel(p, mode)} selected={filters.maxPrice === p} onClick={() => set({ maxPrice: p })} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
