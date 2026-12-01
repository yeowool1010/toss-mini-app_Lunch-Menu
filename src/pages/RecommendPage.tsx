import { useEffect, useRef, useState } from 'react';
import { ConditionPanel } from '../components/ConditionPanel';
import { TicketCard } from '../components/TicketCard';
import { MENUS, toRecItem } from '../data';
import { CATEGORY_LABEL, MEAL_LABEL, MODE_EMOJI, MODE_LABEL, QUICK_PROMPTS, TAG_LABEL, budgetLabel } from '../data/labels';
import { aiErrorMessage, fetchAiRecommendations, type AiRequest } from '../lib/ai';
import { filterMenus, recentEntries, recommend, type RecommendContext } from '../lib/recommend';
import { haptic, shareText } from '../lib/toss';
import type { HistoryEntry, MealTime, Mode, ModeFilters, RecItem, Settings, Snapshot } from '../types';

interface Props {
  mode: Mode;
  onModeChange: (m: Mode) => void;
  mealTime: MealTime;
  onMealTimeChange: (m: MealTime) => void;
  filters: ModeFilters;
  onFiltersChange: (f: ModeFilters) => void;
  history: HistoryEntry[];
  favorites: Snapshot[];
  excluded: Snapshot[];
  settings: Settings;
  onEat: (item: RecItem) => void;
  onToggleFavorite: (item: RecItem) => void;
  onExclude: (item: RecItem) => void;
  toast: (msg: string) => void;
}

type Result = { source: 'ai'; comment: string; items: RecItem[] } | { source: 'random'; items: RecItem[] };

const LOADING_LINES = ['메뉴판 넘기는 중…', '냉장고 뒤져보는 중…', '오늘 기분 읽는 중…', '맛집 리스트 훑는 중…'];
const SHUFFLE_MS = 800;

const tagText = (label: string) => label.split(' ').slice(1).join(' ');

export function RecommendPage(props: Props) {
  const { mode, mealTime, filters, history, favorites, excluded, settings, toast } = props;
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingLine, setLoadingLine] = useState(0);
  const [shuffleItem, setShuffleItem] = useState<RecItem | null>(null);
  const timers = useRef<number[]>([]);
  const randomRef = useRef<HTMLElement>(null);
  const aiRef = useRef<HTMLElement>(null);
  const requestId = useRef(0);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!loading) return;
    const t = window.setInterval(() => setLoadingLine((i) => (i + 1) % LOADING_LINES.length), 1400);
    return () => clearInterval(t);
  }, [loading]);

  const favoriteIds = favorites.map((f) => f.id);
  const ctx: RecommendContext = {
    mode,
    mealTime,
    filters,
    history,
    favoriteIds,
    excludedIds: excluded.map((e) => e.id),
    avoidRecentDays: settings.avoidRecentDays,
    lastShownId: result?.source === 'random' ? result.items[0]?.id : undefined,
  };
  const busy = loading || shuffleItem != null;

  // 🎲 결과는 입력 상자 위, AI 결과는 아래에 보여요. 결과 자리가 화면 밖이면 그쪽으로 스크롤해요.
  const shuffling = shuffleItem != null;
  useEffect(() => {
    const target = loading ? aiRef.current : shuffling ? randomRef.current : null;
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [loading, shuffling]);

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    haptic('tickMedium');
    requestId.current++;
    setLoading(false);
    setResult(null);
    props.onModeChange(m);
  };

  const runRandom = () => {
    const menu = recommend(MENUS, ctx);
    if (!menu) {
      haptic('error');
      toast('조건에 맞는 메뉴가 없어요. 조건을 줄여보세요');
      return;
    }
    const pool = filterMenus(MENUS, ctx);
    setResult(null);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    let elapsed = 0;
    let delay = 45;
    setShuffleItem(toRecItem(pool[0]));
    while (elapsed + delay < SHUFFLE_MS) {
      elapsed += delay;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      timers.current.push(
        window.setTimeout(() => {
          setShuffleItem(toRecItem(pick));
          haptic('tickWeak');
        }, elapsed),
      );
      delay *= 1.2;
    }
    timers.current.push(
      window.setTimeout(() => {
        setShuffleItem(null);
        setResult({ source: 'random', items: [toRecItem(menu)] });
        haptic('success');
      }, SHUFFLE_MS),
    );
  };

  const runAi = async () => {
    haptic('tap');
    const id = ++requestId.current;
    const sameKind = (s: Snapshot) => s.kind === mode;
    const req: AiRequest = {
      mode,
      prompt: prompt.trim(),
      mealTime: mode === 'meal' ? MEAL_LABEL[mealTime] : `${new Date().getHours()}시`,
      categories: filters.categories.map((c) => CATEGORY_LABEL[c]),
      tags: filters.tags.map((t) => tagText(TAG_LABEL[t])),
      budget: budgetLabel(filters.maxPrice, mode),
      recent: [...new Set(recentEntries(history, Math.max(settings.avoidRecentDays, 3)).map((h) => h.item).filter(sameKind).map((s) => s.name))].slice(0, 15),
      favorites: favorites.filter(sameKind).map((s) => s.name).slice(0, 15),
      // "다른 걸로" 눌렀을 때 방금 보여준 메뉴는 빼요.
      excluded: [...(result?.items.map((i) => i.name) ?? []), ...excluded.filter(sameKind).map((s) => s.name)].slice(0, 30),
    };
    setLoading(true);
    setLoadingLine(0);
    setResult(null);
    try {
      const res = await fetchAiRecommendations(req);
      if (id !== requestId.current) return;
      setResult({ source: 'ai', comment: res.comment, items: res.items });
      haptic('success');
    } catch (e) {
      if (id !== requestId.current) return;
      toast(aiErrorMessage(e));
      runRandom();
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  const removeFromResult = (itemId: string) =>
    setResult((r) => {
      if (!r) return r;
      const items = r.items.filter((i) => i.id !== itemId);
      return items.length ? { ...r, items } : null;
    });

  const cardHandlers = (item: RecItem) => ({
    isFavorite: favoriteIds.includes(item.id),
    onEat: () => {
      haptic('confetti');
      props.onEat(item);
      toast(`${item.emoji} ${item.name} 맛있게 드세요! 기록에 남겼어요`);
      setResult(null);
    },
    onToggleFavorite: () => {
      haptic('tap');
      const was = favoriteIds.includes(item.id);
      props.onToggleFavorite(item);
      toast(was ? '찜을 해제했어요' : '찜했어요! 취향에 반영할게요');
    },
    onExclude: () => {
      haptic('tap');
      props.onExclude(item);
      toast(`${item.name}은(는) 앞으로 추천하지 않을게요`);
      removeFromResult(item.id);
    },
    onShare: async () => {
      const r = await shareText(`오늘 ${MODE_LABEL[item.kind]}는 ${item.emoji} ${item.name} 어때요?\n${item.reason ?? item.description}\n\n— 여울세끼에서 추천받았어요`);
      if (r === 'copied') toast('메뉴를 복사했어요');
      else if (r === 'failed') toast('공유하지 못했어요');
    },
  });

  const [now] = useState(() => new Date());
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][now.getDay()];

  return (
    <div className="page">
      <header className="brand">
        <h1 className="brand__logo">
          <img src="/yeoul_600.png" alt="여울세끼" width={600} height={600} />
        </h1>
        <span className="brand__date">
          {now.getMonth() + 1}/{now.getDate()} {weekday}요일
        </span>
      </header>

      <div className="mode" role="tablist" aria-label="추천 종류">
        {(['meal', 'snack'] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            className={`mode__item${mode === m ? ' mode__item--on' : ''}`}
            onClick={() => switchMode(m)}
          >
            <span aria-hidden>{MODE_EMOJI[m]}</span> {MODE_LABEL[m]}
          </button>
        ))}
      </div>

      {/* 🎲 랜덤 결과와 안내는 입력 상자 위 */}
      {(shuffleItem || result?.source === 'random' || (!loading && !result)) && (
        <section className="results" aria-live="polite" ref={randomRef}>
          {shuffleItem && <TicketCard item={shuffleItem} shuffling {...cardHandlers(shuffleItem)} />}

          {result?.source === 'random' &&
            result.items.map((item) => <TicketCard key={item.id} item={item} {...cardHandlers(item)} />)}

          {!loading && !shuffleItem && !result && (
            <div className="hint">
              <span aria-hidden>{mode === 'meal' ? '🥢' : '🧁'}</span>
              <p>
                상황을 적거나 골라서 <b>AI 추천</b>을 받아보세요.
                <br />
                고민하기 싫다면 🎲를 눌러요.
              </p>
            </div>
          )}
        </section>
      )}

      <section className="ask">
        <label className="ask__title" htmlFor="ask-input">
          {mode === 'meal' ? '오늘 어떤 하루였어요?' : '지금 어떤 간식이 당겨요?'}
        </label>
        <textarea
          id="ask-input"
          className="ask__input"
          rows={2}
          maxLength={200}
          placeholder={mode === 'meal' ? '예) 야근해서 지쳤어요, 든든한 거 먹고 싶어요' : '예) 회의 끝나고 당 충전이 필요해요'}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <div className="ask__quick">
          {QUICK_PROMPTS[mode].map((q) => (
            <button
              key={q}
              type="button"
              className={`quick${prompt === q ? ' quick--on' : ''}`}
              onClick={() => {
                haptic('tickWeak');
                setPrompt(prompt === q ? '' : q);
              }}
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* ✨ AI 추천 결과는 입력 상자 아래 */}
      {(loading || result?.source === 'ai') && (
        <section className="results" aria-live="polite" ref={aiRef}>
          {loading && (
            <div className="loading-card">
              <div className="loading-card__plate" aria-hidden>
                {MODE_EMOJI[mode]}
              </div>
              <p>{LOADING_LINES[loadingLine]}</p>
            </div>
          )}

          {result?.source === 'ai' && (
            <>
              {result.comment && (
                <p className="bubble">
                  <span className="bubble__who">AI</span>
                  {result.comment}
                </p>
              )}
              {result.items.map((item, i) => (
                <TicketCard key={item.id} item={item} rank={i} {...cardHandlers(item)} />
              ))}
            </>
          )}
        </section>
      )}

      <ConditionPanel
        mode={mode}
        mealTime={mealTime}
        filters={filters}
        onMealTimeChange={props.onMealTimeChange}
        onChange={props.onFiltersChange}
      />


      <div className="dock">
        <button type="button" className="dice" onClick={runRandom} disabled={busy} aria-label="랜덤으로 뽑기">
          🎲
        </button>
        <button type="button" className="btn btn--tomato dock__main" onClick={runAi} disabled={busy}>
          {loading ? 'AI가 고르는 중…' : result?.source === 'ai' ? '✨ 다른 걸로 추천받기' : `✨ AI ${MODE_LABEL[mode]} 추천받기`}
        </button>
      </div>
    </div>
  );
}
