import { useState } from 'react';
import { MODE_LABEL } from '../data/labels';
import type { HistoryEntry, Mode } from '../types';

interface Props {
  history: HistoryEntry[];
  onRemove: (eatenAt: number) => void;
}

const DAY = 86400000;

function dayKey(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(today) - startOf(d)) / DAY);
  if (diff === 0) return '오늘';
  if (diff === 1) return '어제';
  if (diff < 7) return `${diff}일 전`;
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function timeText(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function HistoryPage({ history, onRemove }: Props) {
  const [now] = useState(() => Date.now());
  const [filter, setFilter] = useState<Mode | 'all'>('all');

  const visible = [...history].filter((h) => filter === 'all' || h.item.kind === filter).sort((a, b) => b.eatenAt - a.eatenAt);

  // 최근 30일 통계
  const month = history.filter((h) => h.eatenAt >= now - 30 * DAY);
  const counts = new Map<string, number>();
  for (const h of month) counts.set(h.item.categoryLabel, (counts.get(h.item.categoryLabel) ?? 0) + 1);
  const stats = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = stats[0]?.[1] ?? 1;
  const mealCount = month.filter((h) => h.item.kind === 'meal').length;
  const snackCount = month.length - mealCount;

  // 날짜별로 묶기
  const groups: { day: string; items: HistoryEntry[] }[] = [];
  for (const h of visible) {
    const day = dayKey(h.eatenAt);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(h);
    else groups.push({ day, items: [h] });
  }

  return (
    <div className="page">
      <h1 className="page__title">먹은 기록</h1>

      {history.length === 0 ? (
        <div className="empty">
          <div className="empty__emoji">🧾</div>
          <p>아직 기록이 없어요.</p>
          <p className="muted">추천받은 메뉴에서 ‘먹을래요’를 누르면 여기에 쌓여요.</p>
        </div>
      ) : (
        <>
          <section className="panel">
            <div className="stat-row">
              <div className="stat">
                <span className="stat__num">{mealCount}</span>
                <span className="stat__label">이번 달 식사</span>
              </div>
              <div className="stat">
                <span className="stat__num">{snackCount}</span>
                <span className="stat__label">이번 달 간식</span>
              </div>
            </div>
            {stats.length > 0 && (
              <ul className="bars">
                {stats.map(([cat, n]) => (
                  <li key={cat} className="bars__row">
                    <span className="bars__label">{cat}</span>
                    <span className="bars__track">
                      <span className="bars__fill" style={{ width: `${(n / max) * 100}%` }} />
                    </span>
                    <span className="bars__value">{n}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="filter-tabs">
            {(['all', 'meal', 'snack'] as const).map((f) => (
              <button key={f} type="button" className={`chip${filter === f ? ' chip--on' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f === 'all' ? '전체' : MODE_LABEL[f]}
              </button>
            ))}
          </div>

          {groups.map((g) => (
            <section key={g.day} className="day">
              <h2 className="day__title">{g.day}</h2>
              <ul className="list">
                {g.items.map((h) => (
                  <li key={h.eatenAt} className="list__item">
                    <span className="list__emoji">{h.item.emoji}</span>
                    <span className="list__body">
                      <strong>{h.item.name}</strong>
                      <span className="muted">
                        {timeText(h.eatenAt)} · {MODE_LABEL[h.item.kind]} · {h.item.categoryLabel}
                      </span>
                    </span>
                    <button type="button" className="text-btn" onClick={() => onRemove(h.eatenAt)} aria-label={`${h.item.name} 기록 삭제`}>
                      삭제
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
