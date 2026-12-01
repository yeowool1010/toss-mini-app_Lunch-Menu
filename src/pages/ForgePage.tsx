import { useEffect, useRef, useState } from 'react';
import { BabyDoodle, BrokenDoodle, Doodle } from '../components/Doodle';
import { NEVER, getTemperament } from '../game/babies';
import {
  BIRTHDAY_LINES,
  BREAK_LINES,
  HUNDRED_DAY,
  NEED,
  START_ME,
  STAGE_INFO,
  ageYears,
  before100,
  breakChance,
  dawnWakeChance,
  fmtAge,
  fmtClock,
  fmtDur,
  hasNightSleep,
  isGentle,
  isNight,
  laborTask,
  meLabel,
  nextSleepPreview,
  pick,
  putToSleep,
  selfCare,
  stageOf,
  type Baby,
  type CareAction,
  type GameState,
  type Me,
} from '../game/rules';
import { MAX_LEVEL, STAGES } from '../game/stages';
import { haptic, shareText } from '../lib/toss';

interface Props {
  game: GameState;
  baby: Baby;
  setGame: (next: GameState | ((prev: GameState) => GameState)) => void;
  toast: (msg: string) => void;
}

type Modal = { kind: 'birthday'; age: number; line: string } | { kind: 'broken'; line: string } | { kind: 'ending' } | null;

const FORGE_MS = 900;
const FORGE_SFX = ['깡!', '깡!!', '깡!!!'];

const ME_ROWS: { key: keyof Me; label: string }[] = [
  { key: 'sleep', label: '잠' },
  { key: 'food', label: '밥' },
  { key: 'clean', label: '씻기' },
];

const CARE: { action: CareAction; label: string; stat: 'naps' | 'showers' | 'meals' }[] = [
  { action: 'sleep', label: '나도 자기', stat: 'naps' },
  { action: 'wash', label: '씻기', stat: 'showers' },
  { action: 'eat', label: '밥 먹기', stat: 'meals' },
];

export function ForgePage({ game, baby, setGame, toast }: Props) {
  const [forging, setForging] = useState(false);
  const [sfx, setSfx] = useState(0);
  const [modal, setModal] = useState<Modal>(null);
  const [float, setFloat] = useState<{ id: number; text: string } | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const t = getTemperament(baby.temperament);
  const age = ageYears(baby.day);
  const stage = STAGES[age];
  const ageStage = stageOf(baby.day);
  const info = STAGE_INFO[ageStage];
  const preview = nextSleepPreview(baby);
  const nap = game.nap;
  const early = before100(baby);
  const through = nap != null && game.through;
  const kindNow = nap != null ? game.sleepKind : null;
  /** 100일 전이고 통잠도 아니면 엄빠는 거의 못 쉬어요 */
  const hard = early && !through;
  const dw = Math.round(dawnWakeChance(baby) * 100);
  const nextBirthday = (age + 1) * 365 + 1 - baby.day;
  const busy = forging || modal != null;
  const babyish = ageStage === 'newborn' || ageStage === 'infant' || ageStage === 'toddler' || ageStage === 'preschool';

  const showFloat = (text: string) => setFloat({ id: Date.now(), text });

  /** 강화하기 = 지금 나이의 육아 노동. 누를 때마다 시간이 흘러요 (클수록 빨리) */
  const enhance = () => {
    if (busy) return;
    haptic('tickMedium');
    setForging(true);
    setSfx(0);
    later(() => setSfx(1), FORGE_MS / 3);
    later(() => setSfx(2), (FORGE_MS * 2) / 3);
    FORGE_SFX.forEach((_, i) => later(() => haptic('tickWeak'), (FORGE_MS / 3) * i));

    later(() => {
      setForging(false);
      const broken = Math.random() < breakChance(game.me);
      const r = putToSleep(baby, game.me);
      const before = ageYears(baby.day);
      const after = ageYears(r.baby.day);
      setGame((g) => ({
        ...g,
        baby: r.baby,
        // 멘붕이면 틈도 날아가고 기절한 만큼 잠은 조금 회복
        me: broken ? { ...r.me, sleep: Math.min(100, r.me.sleep + 20) } : r.me,
        nap: !broken && r.slept > 0 ? r.slept : null,
        through: !broken && r.kind === 'through',
        sleepKind: !broken && r.slept > 0 ? r.kind : null,
        best: Math.max(g.best, after),
        stats: {
          ...g.stats,
          labors: g.stats.labors + 1,
          throughs: g.stats.throughs + (r.kind === 'through' ? 1 : 0),
          broken: g.stats.broken + (broken ? 1 : 0),
        },
      }));

      const what = r.kind === 'nap' && !r.woke && !r.skipped ? STAGE_INFO[stageOf(r.baby.day)].napLabel : '';
      const result = r.woke
        ? `${r.text} → ${fmtDur(r.slept)} 만에 깸`
        : r.skipped
          ? r.text
          : r.nightWake
            ? `밤잠 ${fmtDur(r.slept)} 자다가 ${r.text} (아주 가끔 있는 일)`
            : r.kind === 'through'
              ? `${r.text} (${fmtDur(r.slept)})`
              : r.hungry
                ? `${r.text} → ${fmtDur(r.slept)}까지만 잠`
                : `${r.text} → ${what === '쪽잠' || what === '낮잠' || what === '' ? `${fmtDur(r.slept)} 잠듦!` : `${what} ${fmtDur(r.slept)}`}`;
      showFloat(`[${r.labor}] ${result}`);
      haptic(r.woke || r.skipped ? 'error' : 'tickWeak');

      if (after >= MAX_LEVEL && before < MAX_LEVEL) {
        haptic('confetti');
        setModal({ kind: 'ending' });
      } else if (after > before) {
        haptic('confetti');
        setModal({ kind: 'birthday', age: after, line: pick(BIRTHDAY_LINES) });
      } else if (broken) {
        haptic('error');
        setModal({ kind: 'broken', line: pick(BREAK_LINES) });
      } else if (r.nightStarted) {
        haptic('confetti');
        toast(isGentle(t) ? `드디어!! ${fmtAge(r.baby.day)}, 순둥이 통잠 시작! 이제 저녁에 재우면 아침까지 자요` : `${fmtAge(r.baby.day)}, 밤잠 시작 = 통잠!! 이제 저녁에 재우면 아침까지 자요`);
      } else if (r.hundredDay) {
        haptic('confetti');
        toast('백일의 기적 발동!! 이제 엄빠도 자고 씻고 먹을 수 있어요');
      } else if (r.newStage) {
        toast(`${STAGE_INFO[r.newStage].label} 시기 진입! ${STAGE_INFO[r.newStage].guide}`);
      }
    }, FORGE_MS);
  };

  const care = (action: CareAction, stat: 'naps' | 'showers' | 'meals') => {
    if (busy || nap == null || nap < NEED[action]) return;
    haptic('tap');
    const r = selfCare(action, nap, baby, game.me, game.through);
    setGame((g) => ({ ...g, me: r.me, nap: null, through: false, sleepKind: null, stats: { ...g.stats, [stat]: g.stats[stat] + (r.ok ? 1 : 0) } }));
    showFloat(r.ok ? r.text : `${r.text} (${babyish ? '아기 깸' : '틈 끝'})`);
    haptic(r.ok ? 'success' : 'basicMedium');
  };

  const brag = async (a: number) => {
    const s = STAGES[a];
    const r = await shareText(`[엄빠 강화소]\n우리 애 기질: ${t.name}\n애가 ${a}살 됐고 나는 +${a} ${s.title} 달성함 ㅋㅋ\n"${s.desc}"\n\n너는 몇 강이야?`);
    if (r === 'copied') toast('자랑글을 복사했어요');
    else if (r === 'failed') toast('자랑하지 못했어요');
  };

  const napTitle = kindNow === 'through' ? '통잠이다!!' : kindNow === 'night' ? '밤잠 들었다!' : babyish ? '아기가 잠들었다!' : `${info.napLabel}!`;

  return (
    <div className="page">
      <header className="title">
        <h1>
          엄빠 <em>강화</em>소
        </h1>
        <p className="title__sub">아이가 20살 되면 전설의 육아신 (아마도)</p>
      </header>

      <section className="babybox">
        <BabyDoodle face={nap != null ? 'happy' : t.face} size={84} />
        <div className="babybox__info">
          <b>{t.name}</b>
          <p>
            {info.label} · {fmtAge(baby.day)} · {fmtClock(baby.clock)}{' '}
            {isNight(baby.clock) ? (baby.clock >= 21 * 60 ? '(밤)' : '(새벽)') : baby.clock >= 19 * 60 ? '(저녁)' : '(낮)'}
          </p>
          <p>
            {nap != null ? (
              <>
                {kindNow === 'through' ? '통잠 중!!' : kindNow === 'night' ? '밤잠 중' : babyish ? '쿨쿨 자는 중' : info.napLabel} · <u>틈 {fmtDur(nap)}</u>
              </>
            ) : preview.through ? (
              <>
                다음은 <b className="babybox__through">밤잠(통잠) 약 {fmtDur(preview.length)}</b>
                {preview.dawnWakeChance > 0 && <span className="babybox__hint"> (새벽 깸 {Math.round(preview.dawnWakeChance * 100)}%)</span>}
              </>
            ) : (
              <>
                다음은 {preview.kind === 'night' ? '다시 재우기' : preview.night ? (isGentle(t) ? '밤잠 전이라 수유텀 꽉 채워 잠' : '밤 쪽잠 (아직 밤잠 없음)') : preview.napLabel}{' '}
                <u>약 {fmtDur(preview.length)}</u>
                {preview.skipChance > 0 && <span className="babybox__hint"> (낮잠 거부 {Math.round(preview.skipChance * 100)}%)</span>}
              </>
            )}
          </p>
          <p className="babybox__hint">
            {info.guide}
            {hasNightSleep(baby) ? (babyish ? ` · 새벽 깸 ${dw}%` : '') : t.through >= NEVER ? ' · 밤잠은 돌 지나서' : isGentle(t)
                ? ` · 순둥이라 생후 ${t.through}일부터 통잠 (D-${t.through - baby.day})`
                : ` · 밤잠까지 D-${t.through - baby.day}`}
            {early && ` · 백일까지 D-${HUNDRED_DAY - baby.day + 1}`}
          </p>
        </div>
      </section>

      <section className="me" aria-label="엄빠 상태">
        {ME_ROWS.map(({ key, label }) => {
          const v = game.me[key];
          return (
            <div key={key} className={`me__row${v < 30 ? ' me__row--low' : ''}`}>
              <span className="me__label">{label}</span>
              <span className="me__bar">
                <span style={{ width: `${v}%` }} />
              </span>
              <span className="me__state">{meLabel(key, v)}</span>
            </div>
          );
        })}
        {hard && <p className="me__warn">100일 전: 해 뜨면 못 자고, 새벽엔 수유하느라 못 자요. 씻기·먹기도 거의 실패해요.</p>}
        {early && through && <p className="me__warn me__warn--good">오늘 밤은 통잠! 100일 전이지만 지금은 엄빠도 쉴 수 있어요.</p>}
        {breakChance(game.me) > 0 && (
          <p className="me__warn">상태가 바닥이에요. 이대로 육아하면 멘탈 붕괴 {Math.round(breakChance(game.me) * 100)}%</p>
        )}
      </section>

      <section className={`anvil${forging ? ' anvil--forging' : ''}`} aria-live="polite">
        <div className="anvil__level">
          +{age}
          <small>살</small>
        </div>
        <Doodle level={stage.doodle} className="anvil__doodle" />
        {forging && (
          <div className="anvil__sfx" key={sfx}>
            {FORGE_SFX[sfx]}
          </div>
        )}
        <h2 className="anvil__title">{stage.title}</h2>
        <p className="anvil__desc">{stage.desc}</p>
        <span className="anvil__stat">{stage.stat}</span>
        {age < MAX_LEVEL && <p className="anvil__next">다음 생일(+{age + 1})까지 {nextBirthday}일 · 한 번에 {info.days}일씩 흘러요</p>}
        {float && (
          <div className="float" key={float.id} onAnimationEnd={() => setFloat(null)}>
            {float.text}
          </div>
        )}
      </section>

      {nap != null && (
        <section className="napbox">
          <p className="napbox__title">
            {napTitle} <b>틈 {fmtDur(nap)}</b> — 딱 하나만 고르세요
          </p>
          <div className="napbox__grid">
            {CARE.map(({ action, label, stat }) => (
              <button key={action} type="button" className="btn" onClick={() => care(action, stat)} disabled={busy || nap < NEED[action]}>
                {label}
                <small>{nap < NEED[action] ? `${NEED[action]}분 필요` : hard && action === 'sleep' ? '못 잘 듯' : hard ? '끊길 듯' : ' '}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="dock">
        <button type="button" className="btn btn--forge" onClick={enhance} disabled={busy}>
          {forging ? '깡깡깡…' : '강화하기'}
          {!forging && <small>{nap != null ? `틈 포기하고 → ${laborTask(baby)}` : `${laborTask(baby)} · ${info.days}일 순삭`}</small>}
        </button>
      </div>

      {modal?.kind === 'birthday' && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="result result--success">
            <div className="result__stamp">+{modal.age}살!!</div>
            <Doodle level={STAGES[modal.age].doodle} size={160} />
            <p className="result__move">
              {modal.age === 7 ? '초등학교 입학!' : modal.age === 13 ? '중학교 입학!' : modal.age === 16 ? '고등학교 입학!' : modal.age === 19 ? '성인이 됐다!' : `${modal.age}살 생일`}
            </p>
            <p className="result__line">{modal.line}</p>
            <p className="result__title">
              엄빠 칭호 획득: <b>{STAGES[modal.age].title}</b>
            </p>
            <div className="result__btns">
              {modal.age >= 10 && (
                <button type="button" className="btn btn--ghost" onClick={() => brag(modal.age)}>
                  자랑하기
                </button>
              )}
              <button type="button" className="btn btn--forge" onClick={() => setModal(null)}>
                계속 키우기
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.kind === 'broken' && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="result result--broken">
            <div className="result__stamp">멘탈 붕괴!!!</div>
            <BrokenDoodle />
            <p className="result__line">{modal.line}</p>
            <p className="result__title">시간은 흘렀지만 이번 틈은 기절하느라 날아갔어요. 잠·밥·씻기를 챙기세요.</p>
            <div className="result__btns">
              <button type="button" className="btn btn--forge" onClick={() => setModal(null)}>
                다시 일어나기
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.kind === 'ending' && (
        // 결말 화면 — AI로 결말을 만들 때 이 자리에 src/lib/ai.ts 호출 결과를 넣으면 돼요.
        <div className="modal modal--ending" role="dialog" aria-modal="true">
          <div className="result result--ending">
            <div className="result__stamp">+20살 달성!!!</div>
            <Doodle level={STAGES[MAX_LEVEL].doodle} size={160} />
            <h2 className="ending__title">전설의 육아신 탄생</h2>
            <p className="result__line">
              {t.name}를 스무 살까지 키워 냈습니다.
              <br />
              수많은 새벽과 식은 커피를 지나 당신은 전설이 되었습니다.
              <br />
              <small>…그리고 아이는 오늘도 늦게 들어옵니다.</small>
            </p>
            <div className="result__btns">
              <button type="button" className="btn btn--ghost" onClick={() => brag(MAX_LEVEL)}>
                자랑하기
              </button>
              <button
                type="button"
                className="btn btn--forge"
                onClick={() => {
                  setModal(null);
                  // 아이를 비우면 탄생 화면으로 가요 (새 기질 랜덤)
                  setGame((g) => ({
                    ...g,
                    baby: null,
                    me: START_ME,
                    nap: null,
                    through: false,
                    sleepKind: null,
                    stats: { ...g.stats, endings: g.stats.endings + 1 },
                  }));
                }}
              >
                다음 아기 낳기
                <small>새 기질로 2회차</small>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
