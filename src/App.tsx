import { useCallback, useState } from 'react';
import { Toast } from './components/Toast';
import { snapshotFromLegacy, toSnapshot } from './data';
import { usePersistentState } from './hooks/usePersistentState';
import { currentMealTime } from './lib/recommend';
import { haptic } from './lib/toss';
import { HistoryPage } from './pages/HistoryPage';
import { MyPage } from './pages/MyPage';
import { RecommendPage } from './pages/RecommendPage';
import type { HistoryEntry, Mode, ModeFilters, RecItem, Settings, Snapshot } from './types';

type Tab = 'recommend' | 'history' | 'my';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'recommend', label: '추천', icon: '✦' },
  { id: 'history', label: '기록', icon: '☰' },
  { id: 'my', label: '내 입맛', icon: '♥' },
];

const MAX_HISTORY = 300;
const EMPTY_FILTERS: ModeFilters = { categories: [], tags: [], maxPrice: 3 };

// ---- 이전 버전 저장 형식 호환 ----
function migrateSnapshots(raw: unknown): Snapshot[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(snapshotFromLegacy).filter((s): s is Snapshot => s != null);
}
function migrateHistory(raw: unknown): HistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((h): HistoryEntry | null => {
      if (!h || typeof h !== 'object' || typeof h.eatenAt !== 'number') return null;
      const item = snapshotFromLegacy('item' in h ? h.item : h.menuId);
      return item ? { item, eatenAt: h.eatenAt } : null;
    })
    .filter((h): h is HistoryEntry => h != null);
}

export default function App() {
  const [tab, setTab] = useState<Tab>('recommend');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [mode, setMode] = usePersistentState<Mode>('mode', 'meal');
  // 식사 시간은 매번 현재 시각 기준으로 시작해요.
  const [mealTime, setMealTime] = useState(currentMealTime);
  const [filters, setFilters, filtersLoaded] = usePersistentState<Record<Mode, ModeFilters>>('filters-v2', {
    meal: EMPTY_FILTERS,
    snack: EMPTY_FILTERS,
  });
  const [history, setHistory, historyLoaded] = usePersistentState<HistoryEntry[]>('history', [], migrateHistory);
  const [favorites, setFavorites] = usePersistentState<Snapshot[]>('favorites', [], migrateSnapshots);
  const [excluded, setExcluded] = usePersistentState<Snapshot[]>('excluded', [], migrateSnapshots);
  const [settings, setSettings] = usePersistentState<Settings>('settings', { avoidRecentDays: 2 });

  const toast = useCallback((msg: string) => setToastMsg(msg), []);
  const clearToast = useCallback(() => setToastMsg(null), []);

  const toggleFavorite = (item: RecItem) =>
    setFavorites((prev) => (prev.some((f) => f.id === item.id) ? prev.filter((f) => f.id !== item.id) : [toSnapshot(item), ...prev]));

  if (!filtersLoaded || !historyLoaded) {
    return <div className="boot" aria-busy="true" />;
  }

  return (
    <div className="app">
      <main className="app__main">
        {tab === 'recommend' && (
          <RecommendPage
            mode={mode}
            onModeChange={setMode}
            mealTime={mealTime}
            onMealTimeChange={setMealTime}
            filters={filters[mode]}
            onFiltersChange={(f) => setFilters((prev) => ({ ...prev, [mode]: f }))}
            history={history}
            favorites={favorites}
            excluded={excluded}
            settings={settings}
            onEat={(item) => setHistory((prev) => [{ item: toSnapshot(item), eatenAt: Date.now() }, ...prev].slice(0, MAX_HISTORY))}
            onToggleFavorite={toggleFavorite}
            onExclude={(item) => {
              setExcluded((prev) => (prev.some((e) => e.id === item.id) ? prev : [...prev, toSnapshot(item)]));
              setFavorites((prev) => prev.filter((f) => f.id !== item.id));
            }}
            toast={toast}
          />
        )}
        {tab === 'history' && <HistoryPage history={history} onRemove={(ts) => setHistory((prev) => prev.filter((h) => h.eatenAt !== ts))} />}
        {tab === 'my' && (
          <MyPage
            favorites={favorites}
            excluded={excluded}
            settings={settings}
            onRemoveFavorite={(id) => setFavorites((prev) => prev.filter((f) => f.id !== id))}
            onUnexclude={(id) => setExcluded((prev) => prev.filter((e) => e.id !== id))}
            onSettingsChange={setSettings}
            onReset={() => {
              setHistory([]);
              setFavorites([]);
              setExcluded([]);
              toast('모든 기록을 지웠어요');
            }}
          />
        )}
      </main>

      <nav className="nav" aria-label="메뉴">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav__item${tab === t.id ? ' nav__item--on' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => {
              if (t.id !== tab) haptic('tickWeak');
              setTab(t.id);
              window.scrollTo(0, 0);
            }}
          >
            <span className="nav__icon" aria-hidden>
              {t.icon}
            </span>
            {t.label}
          </button>
        ))}
      </nav>

      <Toast message={toastMsg} onDone={clearToast} />
    </div>
  );
}
