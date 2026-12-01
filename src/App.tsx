import { useCallback, useEffect, useState } from 'react';
import { Toast } from './components/Toast';
import { NEW_GAME, START_ME, loadState, newBaby, withAge, type GameState } from './game/rules';
import { usePersistentState } from './hooks/usePersistentState';
import { haptic } from './lib/toss';
import { BirthPage } from './pages/BirthPage';
import { DexPage } from './pages/DexPage';
import { ForgePage } from './pages/ForgePage';

type Tab = 'forge' | 'dex';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'forge', label: '강화소', icon: '+' },
  { id: 'dex', label: '도감', icon: '?' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('forge');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [rawGame, setGame, loaded] = usePersistentState<GameState>('game', NEW_GAME, loadState);
  // 도감 최고 나이를 지금 나이에 맞춰요 (화면은 즉시, 저장은 아래 effect)
  const game = withAge(rawGame);
  useEffect(() => {
    if (loaded && game !== rawGame) setGame(withAge);
  }, [loaded, game, rawGame, setGame]);

  const toast = useCallback((msg: string) => setToastMsg(msg), []);
  const clearToast = useCallback(() => setToastMsg(null), []);

  if (!loaded) return <div className="boot" aria-busy="true" />;

  // 아기가 없으면(처음 시작 · 다음 아기) 탄생 화면부터
  if (!game.baby) {
    return (
      <div className="app">
        <BirthPage
          order={game.babies + 1}
          onStart={(t) => {
            setGame((g) => ({ ...g, baby: newBaby(t), babies: g.babies + 1, me: START_ME, nap: null, through: false, sleepKind: null }));
            setTab('forge');
            window.scrollTo(0, 0);
          }}
        />
        <Toast message={toastMsg} onDone={clearToast} />
      </div>
    );
  }

  return (
    <div className="app">
      <main className="app__main">
        {tab === 'forge' && <ForgePage game={game} baby={game.baby} setGame={setGame} toast={toast} />}
        {tab === 'dex' && (
          <DexPage
            game={game}
            onReset={() => {
              setGame(NEW_GAME);
              toast('기억을 지웠어요. 새 아기가 찾아와요');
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
