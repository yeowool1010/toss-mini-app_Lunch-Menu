/** 육아 시뮬레이션 — 아이 수면·성장(0~20살), 엄빠 상태(잠·밥·씻기), 시기별 육아 노동, 랜덤 대사 */
import { getTemperament, type Temperament } from './babies';
import { MAX_LEVEL } from './stages';

export interface Baby {
  /** 기질 id (babies.ts) */
  temperament: string;
  /** 생후 일수 (육아 노동 한 번마다 시기별로 며칠씩 순삭) */
  day: number;
  /** 지금 시각 (자정부터 분) */
  clock: number;
  /** 재운 횟수 — 수면 훈련 효과 */
  trained: number;
  /** 지금까지 한 번에 잔 최장 시간(분) */
  longest: number;
  /** 마지막으로 잔(또는 학교 간) 시간(분) — 다음 차례에 시계를 그만큼 넘겨요 */
  lastNap: number;
}

/** 엄빠 상태 0~100 */
export interface Me {
  sleep: number;
  food: number;
  clean: number;
}

export interface GameState {
  /** 지금까지 키워 본 최고 나이 (도감 해금) */
  best: number;
  /** 지금 키우는 아이. 없으면 탄생 화면부터 */
  baby: Baby | null;
  /** 지금까지 태어난 아이 수 */
  babies: number;
  me: Me;
  /** 아이가 자는(학교 간) 틈(분). 하나만 골라 쓸 수 있고, 쓰면 사라져요. null = 아이가 엄빠 옆에 있음 */
  nap: number | null;
  /** 지금 잠이 밤잠(통잠)인지 — 통잠이면 100일 전이라도 엄빠도 잘 수 있어요 */
  through: boolean;
  /** 지금 잠 종류 (화면 표시용) */
  sleepKind: SleepKind | null;
  stats: {
    /** 육아 노동(강화) 횟수 */
    labors: number;
    /** 통잠 횟수 */
    throughs: number;
    /** 멘탈 붕괴 */
    broken: number;
    naps: number;
    showers: number;
    meals: number;
    endings: number;
  };
}

export const START_ME: Me = { sleep: 60, food: 70, clean: 80 };

export const NEW_GAME: GameState = {
  best: 0,
  baby: null,
  babies: 0,
  me: START_ME,
  nap: null,
  through: false,
  sleepKind: null,
  stats: { labors: 0, throughs: 0, broken: 0, naps: 0, showers: 0, meals: 0, endings: 0 },
};

/** 아기는 오후 2시에 태어나요 */
const BIRTH_CLOCK = 14 * 60;

export function newBaby(t: Temperament): Baby {
  return { temperament: t.id, day: 1, clock: BIRTH_CLOCK, trained: 0, longest: 0, lastNap: 0 };
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** 저장된 값이 깨졌거나 예전 형식이면 안전하게 채워요. */
export function loadState(raw: unknown): GameState {
  if (!raw || typeof raw !== 'object') return NEW_GAME;
  const r = raw as Partial<GameState>;
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const b = r.baby;
  const baby: Baby | null =
    b && typeof b === 'object' && typeof b.temperament === 'string' && typeof b.day === 'number'
      ? { temperament: b.temperament, day: num(b.day, 1), clock: num(b.clock, BIRTH_CLOCK) % 1440, trained: num(b.trained, 0), longest: num(b.longest, 0), lastNap: num(b.lastNap, 0) }
      : null;
  const m = (r.me ?? {}) as Partial<Me>;
  const st: Record<string, unknown> = (r.stats as Record<string, unknown> | undefined) ?? {};
  return withAge({
    best: Math.min(MAX_LEVEL, Math.max(0, Math.floor(num(r.best, 0)))),
    baby,
    babies: Math.max(baby ? 1 : 0, Math.floor(num(r.babies, 0))),
    me: baby ? { sleep: clamp(num(m.sleep, START_ME.sleep)), food: clamp(num(m.food, START_ME.food)), clean: clamp(num(m.clean, START_ME.clean)) } : START_ME,
    nap: baby && typeof r.nap === 'number' ? r.nap : null,
    through: baby != null && r.through === true,
    sleepKind: baby && typeof r.nap === 'number' && (r.sleepKind === 'nap' || r.sleepKind === 'night' || r.sleepKind === 'through') ? r.sleepKind : null,
    stats: {
      labors: num(st.labors, num(st.tries, 0)),
      throughs: num(st.throughs, 0),
      broken: num(st.broken, 0),
      naps: num(st.naps, 0),
      showers: num(st.showers, 0),
      meals: num(st.meals, 0),
      endings: num(st.endings, 0),
    },
  });
}

// ---------- 나이 ----------
/** 만 나이 (0~20) — 메인의 +N */
export const ageYears = (day: number) => Math.min(MAX_LEVEL, Math.floor((day - 1) / 365));
/** 최고 나이(도감)를 지금 나이에 맞춰요 */
export function withAge(g: GameState): GameState {
  if (!g.baby) return g;
  const a = ageYears(g.baby.day);
  return g.best >= a ? g : { ...g, best: a };
}

// ---------- 시간 ----------
export const HUNDRED_DAY = 100;
export const before100 = (baby: Baby) => baby.day <= HUNDRED_DAY;
export const isNight = (clock: number) => {
  const h = Math.floor(clock / 60);
  return h >= 21 || h < 7;
};

/** 분 → "3시간 20분" */
export function fmtDur(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h.toLocaleString()}시간` : `${h.toLocaleString()}시간 ${m}분`;
}

/** "오후 3:20" */
export function fmtClock(clock: number): string {
  const h = Math.floor(clock / 60);
  const m = clock % 60;
  const ampm = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${h12}:${String(m).padStart(2, '0')}`;
}

// ---------- 시기 ----------
/*
 * 나이대별 수면 (참고 기준)
 *   신생아 0~3개월  하루 14~17시간 · 낮밤 구분 없이 2~4시간 간격
 *   영아   4~11개월 하루 12~15시간 · 낮잠 2~3회(총 3~4시간) + 밤잠 10~11시간
 *   걸음마 1~2세    하루 11~14시간 · 낮잠 1~2회(총 2~3시간) + 밤잠 10~11시간
 *   유아   3~6세    하루 10~13시간 · 낮잠 0~1회(1시간 이내) + 밤잠 10~11시간
 *   초등 7~12세 / 중등 13~15세 / 고등 16~18세 / 성인 19~20세 — 낮엔 학교(학원·야자·알바), 밤잠은 점점 짧아져요
 */
export type AgeStage = 'newborn' | 'infant' | 'toddler' | 'preschool' | 'school' | 'middle' | 'high' | 'adult';

interface StageInfo {
  label: string;
  /** 시작 생후 일수 */
  from: number;
  /** 화면에 보여줄 수면 기준 */
  guide: string;
  /** 육아 노동 한 번마다 흐르는 생후 일수 — 클수록 시간이 빨리 흘러요 */
  days: number;
  /** 낮 동안 아이가 없는(자는) 시간 범위(분) — 낮잠, 또는 학교 간 사이 */
  nap: [number, number];
  /** 낮 틈 이름 */
  napLabel: string;
  /** 깨어 있는 시간 범위(분) */
  awake: [number, number];
  /** 밤잠 길이 범위(분) */
  night: [number, number];
  /** 낮잠 거부 확률 */
  skip: number;
  /** 학교 다니는 시기면 잠드는 시각 (분) */
  bedtime?: number;
}

const Y = 365;
export const STAGE_INFO: Record<AgeStage, StageInfo> = {
  newborn: { label: '신생아', from: 0, guide: '하루 14~17시간 · 낮밤 없이 2~4시간 간격', days: 2, nap: [60, 150], napLabel: '쪽잠', awake: [45, 75], night: [600, 660], skip: 0 },
  infant: { label: '영아', from: 120, guide: '낮잠 2~3회(총 3~4시간) + 밤잠 10~11시간', days: 5, nap: [60, 110], napLabel: '낮잠', awake: [120, 180], night: [600, 660], skip: 0 },
  toddler: { label: '걸음마', from: Y, guide: '낮잠 1~2회(총 2~3시간) + 밤잠 10~11시간', days: 10, nap: [90, 150], napLabel: '낮잠', awake: [240, 300], night: [600, 660], skip: 0.15 },
  preschool: { label: '유아', from: 3 * Y, guide: '낮잠 0~1회(1시간 이내) + 밤잠 10~11시간', days: 20, nap: [30, 60], napLabel: '낮잠', awake: [300, 360], night: [600, 660], skip: 0.5 },
  school: { label: '초등학생', from: 7 * Y, guide: '낮엔 학교·학원 + 밤잠 9~10시간', days: 45, nap: [300, 360], napLabel: '학교 간 사이', awake: [60, 60], night: [540, 600], skip: 0, bedtime: 21 * 60 + 30 },
  middle: { label: '중학생', from: 13 * Y, guide: '학교+학원 + 밤잠 8~9시간', days: 60, nap: [420, 480], napLabel: '학교·학원 간 사이', awake: [60, 60], night: [480, 540], skip: 0, bedtime: 22 * 60 + 30 },
  high: { label: '고등학생', from: 16 * Y, guide: '학교+야자 + 밤잠 6~7시간', days: 60, nap: [540, 600], napLabel: '야자 간 사이', awake: [45, 45], night: [360, 420], skip: 0, bedtime: 23 * 60 + 30 },
  adult: { label: '성인', from: 19 * Y, guide: '알아서 자고 알아서 나감', days: 60, nap: [360, 480], napLabel: '알바·학교 간 사이', awake: [90, 90], night: [420, 480], skip: 0, bedtime: 23 * 60 + 30 },
};
const STAGE_ORDER: AgeStage[] = ['newborn', 'infant', 'toddler', 'preschool', 'school', 'middle', 'high', 'adult'];
const isSchoolAge = (stage: AgeStage) => STAGE_INFO[stage].bedtime != null;

export function stageOf(day: number): AgeStage {
  let s: AgeStage = 'newborn';
  for (const k of STAGE_ORDER) if (day >= STAGE_INFO[k].from) s = k;
  return s;
}

/** "생후 45일" / "7개월" / "2살 3개월" / "9살 (초3)" */
export function fmtAge(day: number): string {
  if (day < 120) return `생후 ${day}일`;
  if (day < Y) return `${Math.floor(day / 30.4)}개월`;
  const a = ageYears(day);
  if (a < 7) return `${a}살 ${Math.floor(((day - 1) % Y) / 30.4)}개월`;
  const grade = a <= 12 ? `초${a - 6}` : a <= 15 ? `중${a - 12}` : a <= 18 ? `고${a - 15}` : '성인';
  return `${a}살 (${grade})`;
}

/** 수유 간격 상한 — 분유를 아무리 많이 먹어도 4시간 안에 다시 배고파요 (신생아·영아) */
export const FEED_INTERVAL = 240;
const lerp = (a: number, b: number, g: number) => a + (b - a) * g;
const round5 = (n: number) => Math.max(10, Math.round(n / 5) * 5);
const noise = (n: number) => n * (0.9 + Math.random() * 0.2);

/** 순한 기질 (천사·감자) — 60일부터 밤잠(통잠), 그 전에도 밤엔 수유텀 꽉 채워 자요 */
export const isGentle = (t: Temperament) => t.through < 100;
/** 돌이 지나면(걸음마 시기) 올빼미·알람시계 같은 극단적인 버릇은 사라져요 */
const quirky = (baby: Baby) => baby.day < STAGE_INFO.toddler.from;
/**
 * 밤잠이 시작됐는지 — 신생아는 밤잠 없이 쪽잠만 자요.
 * 순한 아기는 60일, 보통 100일부터 밤잠(=통잠)이 생겨요. 올빼미·알람시계는 돌이 지나야 생겨요.
 */
export const hasNightSleep = (baby: Baby) => !quirky(baby) || baby.day >= getTemperament(baby.temperament).through;
/** 저녁(19~24시)에 잠들면 밤잠이에요 (밤잠이 시작된 아기만) */
export const isEvening = (clock: number) => clock >= 19 * 60;
/**
 * 밤잠이 시작되면 그게 곧 통잠이에요. 다만 아주 가끔 새벽에 깨요 — 그 확률.
 * 기질이 예민할수록 자주 깨고, 100일 전(순한 아기)엔 조금 더 깨고, 클수록 덜 깨요.
 */
export function dawnWakeChance(baby: Baby): number {
  const t = getTemperament(baby.temperament);
  if (!hasNightSleep(baby)) return 0;
  const stage = stageOf(baby.day);
  const rate = t.through >= 9999 ? 0.5 : t.throughRate;
  const ageMul = before100(baby) ? 1.5 : stage === 'infant' || stage === 'newborn' ? 1 : stage === 'toddler' ? 0.7 : stage === 'preschool' ? 0.5 : 0.25;
  return Math.min(0.3, (1 - rate) * 0.4 * ageMul);
}

/** 단계 안에서 얼마나 자랐는지 (0~1) — 생후 일수 + 수면 훈련 */
function growth(baby: Baby): number {
  const t = getTemperament(baby.temperament);
  const stage = stageOf(baby.day);
  const i = STAGE_ORDER.indexOf(stage);
  const next = STAGE_ORDER[i + 1];
  const to = next ? STAGE_INFO[next].from : STAGE_INFO[stage].from + 730;
  const p = (baby.day - STAGE_INFO[stage].from) / (to - STAGE_INFO[stage].from);
  return Math.min(1, Math.max(0, 0.15 + 0.6 * p + Math.min(0.25, baby.trained * 0.005 * t.trainMul)));
}

/** 깨어 있는 시간. 밤중에 깼으면(밤수·악몽) 20~45분 만에 다시 재워요 */
function awakeFor(baby: Baby, r: number): number {
  const stage = stageOf(baby.day);
  const wake = (baby.clock + baby.lastNap) % 1440;
  if (stage !== 'newborn' && baby.lastNap > 0 && wake < 5 * 60) return Math.round(lerp(20, 45, r));
  const [a, b] = STAGE_INFO[stage].awake;
  return Math.round(lerp(a, b, r));
}
/** 한 번에 잘 수 있는 최대 시간 = 수유 간격 4시간 − 깨어 있는 시간 */
export const napCap = (baby: Baby) => FEED_INTERVAL - STAGE_INFO[stageOf(baby.day)].awake[0];

/** 다음 차례 시작 시각. 늦은 오후 낮잠은 건너뛰고 밤잠으로, 학교 다니면 아침엔 등교·오후엔 잠자리 */
function sleepClock(baby: Baby, awake: number): number {
  const stage = stageOf(baby.day);
  const info = STAGE_INFO[stage];
  const wake = (baby.clock + baby.lastNap) % 1440;
  if (info.bedtime != null) {
    // 새벽에 깼으면 다시 재우고, 아침(정오 전)이면 등교, 오후·저녁이면 잠자리
    if (wake < 5 * 60) return (wake + awake) % 1440;
    return wake < 12 * 60 ? Math.max(wake + awake, 8 * 60) % 1440 : Math.max(wake, info.bedtime);
  }
  let c = (wake + awake) % 1440;
  if (stage !== 'newborn') {
    const lateFrom = stage === 'infant' ? 17 * 60 + 30 : 16 * 60;
    if (c >= lateFrom && c < 19 * 60) c = stage === 'infant' ? 19 * 60 + 30 : 20 * 60;
  }
  return c;
}

/**
 * nap = 낮잠·쪽잠 (밤잠 시작 전엔 밤에도 쪽잠) / 학교 간 사이
 * night = 밤잠 중 아주 가끔 새벽에 깼을 때 (깨기 전까지 / 다시 재워서 아침까지)
 * through = 통잠 = 밤잠 (밤잠이 시작된 아이는 저녁부터 아침까지)
 */
export type SleepKind = 'nap' | 'night' | 'through';

/** 밤 시간대 (19~5시). 새벽 5시 이후에 깨면 아침이에요 */
export const isNightTime = (clock: number) => isEvening(clock) || clock < 5 * 60;
const untilMorning = (clock: number) => (7 * 60 - clock + 1440) % 1440;

interface SleepPlan {
  kind: 'nap' | 'night';
  length: number;
  hungry: boolean;
}

/** 통잠이 아닐 때의 계획 (낮잠 / 학교 / 밤잠 전 쪽잠 / 밤잠 중 깬 뒤 다시 재우기) */
function planSleep(baby: Baby): SleepPlan {
  const t = getTemperament(baby.temperament);
  const stage = stageOf(baby.day);
  const info = STAGE_INFO[stage];
  const nightTime = isNightTime(baby.clock);
  const g = growth(baby);

  // 학교 다니는 시기: 낮엔 학교, 밤엔 아침까지
  if (isSchoolAge(stage)) {
    if (nightTime) return { kind: 'night', length: round5(Math.max(60, untilMorning(baby.clock))), hungry: false };
    return { kind: 'nap', length: round5(lerp(info.nap[0], info.nap[1], g)), hungry: false };
  }

  const q = quirky(baby);
  const timeMul = !q ? 1 : nightTime ? (t.nightMul ?? 1) : (t.dayMul ?? 1);
  const maxNap = q ? t.maxNap : Infinity;
  const feedCap = napCap(baby);
  // 수유텀 4시간: 신생아·영아만
  const feeds = stage === 'newborn' || stage === 'infant';
  const cap = feeds ? Math.min(maxNap, feedCap) : maxNap;

  if (nightTime && hasNightSleep(baby)) {
    // 밤잠 중 깬 뒤엔 아침까지
    const want = (isEvening(baby.clock) ? lerp(180, 300, g) : untilMorning(baby.clock)) * t.sleepMul * timeMul;
    return { kind: 'night', length: round5(Math.min(cap, want, untilMorning(baby.clock) + 30)), hungry: feeds && want > feedCap };
  }
  // 순한 아기는 밤잠 시작 전에도 밤엔 수유텀을 꽉 채워 자요 (배고플 때만 깸)
  if (nightTime && isGentle(t)) return { kind: 'nap', length: round5(cap), hungry: true };
  // 낮잠, 또는 밤잠 시작 전의 밤 쪽잠 (2~4시간)
  const [lo, hi] = stage === 'newborn' ? info.nap : nightTime ? [120, 240] : info.nap;
  const want = lerp(lo, hi, g) * t.sleepMul * timeMul;
  return { kind: 'nap', length: round5(Math.min(cap, want)), hungry: feeds && want > feedCap };
}

/** 화면용 — 지금 육아하면 어떻게 될지 (평균값) */
export function nextSleepPreview(baby: Baby) {
  const b = { ...baby, clock: sleepClock(baby, awakeFor(baby, 0.5)) };
  const plan = planSleep(b);
  const stage = stageOf(b.day);
  const night = isNightTime(b.clock);
  const through = isEvening(b.clock) && hasNightSleep(b);
  return {
    clock: b.clock,
    /** 밤 시간대인지 */
    night,
    /** 밤잠인지 (밤잠 시작 전이면 밤에도 쪽잠) */
    kind: plan.kind,
    /** 낮 틈 이름 (낮잠 / 학교 간 사이 …) */
    napLabel: STAGE_INFO[stage].napLabel,
    length: through ? Math.round((STAGE_INFO[stage].night[0] + STAGE_INFO[stage].night[1]) / 2) : plan.length,
    /** 저녁 + 밤잠 시작된 아이 → 밤잠(통잠) */
    through,
    dawnWakeChance: dawnWakeChance(b),
    skipChance: night ? 0 : STAGE_INFO[stage].skip,
  };
}

// ---------- 육아 노동 (시기별) ----------
/** 아이와 함께 하는 일 — 끝나면 아이가 자거나 학교에 가요 */
const LABOR: Record<AgeStage, { day: string[]; night: string[] }> = {
  newborn: {
    day: ['수유하고 트림시키고 재우기', '기저귀 갈고 재우기', '속싸개 꽁꽁 싸서 재우기', '안고 스쿼트하며 재우기', '젖병 12개 소독하고 재우기'],
    night: ['새벽 수유하고 다시 재우기', '눈 감고 기저귀 갈고 재우기'],
  },
  infant: {
    day: ['이유식 먹이기 (바닥 시식 포함)', '목욕시키기 (물 튀김 주의)', '뒤집기 응원하기', '치발기 소독하기', '배밀이 따라다니기'],
    night: ['목욕→로션→자장가 밤잠 의식', '밤수 먹이고 재우기'],
  },
  toddler: {
    day: ['유아식 먹이기 (반은 바닥행)', '놀이터 3시간 출동', '손가락으로 가리키는 것마다 이름 알려주기 100번', '장난감 정리 (1초 후 원상복구)', '떼쓰기 진압하기'],
    night: ['목욕→양치 전쟁→책 3권 읽어주기', '물병 가리키며 "으어어" → 물 주고 재우기'],
  },
  preschool: {
    day: ['어린이집 등원 전쟁', '씻기기 (알몸으로 도망 다님)', '학습지 같이 하기 (사실상 대신 함)', '"왜?" 질문 47연타 방어', '블록 성 같이 짓기 (밟으면 안 됨)'],
    night: ['양치시키고 동화책 7권 읽어주기', '"한 번만 더" 협상 끝에 재우기'],
  },
  school: {
    day: ['등교 준비물 챙기기 (실내화 어디 감)', '알림장 해독하기', '받아쓰기 연습 시키기', '학원 3군데 픽업 순회'],
    night: ['숙제 도와주기 (사실상 대신 함)', '준비물 밤 11시에 기억해 내고 편의점 질주', '"5분만 더" 게임 협상 후 재우기'],
  },
  middle: {
    day: ['교복 세탁 & 다림질', '학원비 결제 (통장 눈물)', '아침밥 차려놓고 "안 먹어" 듣기', '단체 대화방 공지 확인'],
    night: ['사춘기 대화 시도 (단답 수집)', '시험 기간 야식 배달', '폰 압수 협상 테이블'],
  },
  high: {
    day: ['새벽 도시락 싸기', '입시 설명회 출석', '수행평가 자료 같이 찾기', '모의고사 성적표 보고 표정 관리'],
    night: ['야자 끝나고 독서실 픽업', '수능 D-day 세며 간식 배달', '진로 상담 (서로 모름)'],
  },
  adult: {
    day: ['운전 연수 조수석 (생명 위협)', '용돈 협상 테이블', '자취방 구경 따라가기', '대학 과제 야식 배달'],
    night: ['늦게 들어오는 거 기다리다 소파에서 잠', '"엄빠 나 오늘 늦어" 문자 기다리기'],
  },
};

/** 지금 해야 할 육아 노동 (같은 차례엔 같은 일) */
export function laborTask(baby: Baby): string {
  const list = LABOR[stageOf(baby.day)][nextSleepPreview(baby).night ? 'night' : 'day'];
  return list[(baby.trained + baby.day) % list.length];
}

/** 시간이 흐르면 엄빠 상태가 떨어져요 (시간당 잠 -3, 밥 -5, 씻기 -2) */
function decay(me: Me, minutes: number): Me {
  const h = minutes / 60;
  return { sleep: clamp(me.sleep - h * 3), food: clamp(me.food - h * 5), clean: clamp(me.clean - h * 2) };
}

export interface PutToSleepResult {
  /** 방금 한 육아 노동 */
  labor: string;
  text: string;
  /** 아이가 잔(학교 간) 시간 = 엄빠가 쓸 수 있는 틈(분). 0이면 틈 없음 */
  slept: number;
  kind: SleepKind;
  /** 재우기 실패 (눕히자마자 깸) */
  woke: boolean;
  /** 낮잠 거부 */
  skipped: boolean;
  /** 밤잠 중 새벽에 깼는지 */
  nightWake: boolean;
  /** 더 잘 수 있었는데 수유 간격 때문에 깸 */
  hungry: boolean;
  /** 이번에 백일을 넘겼는지 */
  hundredDay: boolean;
  /** 이번에 밤잠이 시작됐는지 */
  nightStarted: boolean;
  /** 이번에 새 시기로 넘어갔으면 그 시기 */
  newStage: AgeStage | null;
  baby: Baby;
  me: Me;
}

const GENERIC_EVENTS: Record<AgeStage, string[]> = {
  newborn: ['자장가 47곡 완창', '백색소음 볼륨 MAX', '포대기 장인 모드 발동', '토닥토닥 1,200회', '쪽쪽이 찾기 3초 컷'],
  infant: ['이유식 먹고 배불러서 꿀잠', '뒤집기 연습하다 지쳐 잠', '유모차로 동네 7바퀴', '배우자 찬스! "내가 재울게"'],
  toddler: ['놀이터 3시간 뛰고 기절', '졸린데 안 자겠다고 드러누워 버티다 3초 만에 잠', '카시트에서 기절. 옮기다 깰까 봐 차에서 대기'],
  preschool: ['어린이집 다녀와서 소파에서 기절', '"한 권만 더" 동화책 7권째에 잠', '"엄빠 나 안 졸려" 하더니 코 골기 시작'],
  school: ['학교 갔다. 집에 평화가 찾아옴', '실내화 가방 들고 뛰어감. 문 닫히는 소리가 음악 같다', '"다녀오겠습니다!" (뒤도 안 돌아봄)'],
  middle: ['"다녀올게" 없이 문 닫힘', '학교 갔다가 바로 학원. 밤 10시 귀가 예정', '현관에서 "응"만 남기고 사라짐'],
  high: ['새벽같이 나갔다. 야자 끝나면 밤 10시', '도시락 2개 챙겨서 출발', '"오늘 늦어" 한마디 남기고 등교'],
  adult: ['"알아서 할게" 하고 나감', '알바 갔다. 용돈 요청이 줄길 기대함', '수업 간다더니 친구랑 카페 인증샷 올라옴'],
};
/** 밤잠 시작 전의 밤 — 쪽잠 */
const NO_NIGHT_EVENTS = ['밤인지 낮인지 아기는 모름', '밤잠? 그런 거 아직 없음. 쪽잠 중', '새벽 3시, 아기는 파티 중'];
/** 순한 아기의 밤잠 시작 전 밤 — 배고플 때만 깨고 바로 다시 잠 */
const GENTLE_NIGHT_EVENTS = [
  '밤수만 먹고 바로 꿀잠. 효도 예약',
  '배고파서 딱 한 번 "응애". 먹이니 바로 잠',
  '신생아라 4시간마다 배고플 뿐, 울지도 않고 다시 잠',
];
/** 밤잠(통잠) 중 아주 가끔 새벽에 깸 */
const NIGHT_WAKE_EVENTS: Record<AgeStage, string[]> = {
  newborn: ['밤잠 들었다가 새벽 수유로 깸', '잘 자다가 새벽에 "응애" 한 번'],
  infant: ['밤수 시간! 새벽 2시에 깸', '새벽 4시, 이유 없이 깨서 옹알이 콘서트', '잘 자다가 이 나느라 깸'],
  toddler: ['새벽에 깨서 엄빠 침대로 기어 옴', '자다가 울면서 깸. 물 먹이니 조용', '새벽 3시 기습 기상'],
  preschool: ['무서운 꿈 꿨다고 엄빠 침대로', '자다가 화장실 가고 싶대', '새벽에 깨서 "아침이야?" 10번 물어봄'],
  school: ['새벽에 이불 걷어차고 추워서 깸', '무서운 영상 봤다고 엄빠 방으로'],
  middle: ['새벽 2시까지 몰래 폰 하다 걸림'],
  high: ['새벽 3시까지 공부하다 배고프대'],
  adult: ['새벽 2시 귀가. 엄빠는 현관 센서등에 깸'],
};
/** 밤잠 중 깬 뒤 다시 재우기 → 아침까지 */
const RESETTLE_EVENTS = ['다시 재우기 성공. 아침까지 쭉', '토닥토닥 20분 만에 다시 잠', '반쯤 눈 감고 재웠다. 기억 안 남'];
/** 통잠 — 밤잠을 아침까지 한 번도 안 깸 */
const THROUGH_EVENTS: Record<'baby' | AgeStage, string[]> = {
  baby: ['통잠!!! 아침까지 안 깼다. 숨 쉬는지 3번 확인함', '밤잠 의식(목욕→로션→책→자장가) 완벽 수행 → 통잠', '저녁에 눕혔는데 눈 떠 보니 아침. 엄빠 울음 터짐'],
  newborn: [],
  infant: [],
  toddler: [],
  preschool: [],
  school: ['불 끄고 1분 만에 코 골기 시작', '"엄빠 잘 자" 하고 잠. 심쿵'],
  middle: ['방문 닫히고 조용. 자는 건지 폰 하는 건지 모름', '불 꺼짐 확인. 오늘은 일찍 잠'],
  high: ['책상에 엎드려 잠. 담요 덮어줌', '밤 12시 넘어 겨우 잠'],
  adult: ['언제 들어왔는지 모르는데 자고 있음', '"깨우지 마" 메모 붙이고 잠'],
};
const HUNGRY_EVENTS = [
  '더 잘 수 있었는데 배꼽시계 작동 (수유텀 4시간)',
  '분유 200ml 원샷했는데도 4시간 만에 배고프대',
  '꿀잠 중 갑자기 입을 쩝쩝. 수유 시간입니다',
];
const SKIP_EVENTS = ['낮잠 거부! "나 이제 아기 아니야"', '눕혔더니 천장 보며 노래 부름. 낮잠 실패', '낮잠 시간에 숨바꼭질 시작함'];
const WAKE_EVENTS = ['눕히자마자 깼다…', '택배 노크에 기상', '본인 방귀 소리에 기상', '엄빠가 재채기함. 끝'];

/** 육아 노동 — 아이와 시간을 보내고 나면 아이가 자거나 학교에 가요. 시기마다 며칠씩 순삭돼요. */
export function putToSleep(baby: Baby, me: Me): PutToSleepResult {
  const t = getTemperament(baby.temperament);
  const stage = stageOf(baby.day);
  const info = STAGE_INFO[stage];
  const school = isSchoolAge(stage);
  const labor = laborTask(baby);
  const awake = awakeFor(baby, Math.random());
  const sleeping: Baby = { ...baby, clock: sleepClock(baby, awake) };
  const plan = planSleep(sleeping);
  const evening = isEvening(sleeping.clock);
  const nightTime = isNightTime(sleeping.clock);

  const woke = !school && Math.random() < t.wakeChance;
  // 낮잠 거부는 낮에만
  const skipped = !woke && !nightTime && Math.random() < info.skip;
  // 밤잠이 시작된 아이를 저녁에 눕히면 밤잠 = 통잠. 아주 가끔 새벽에 깨요
  const bedtime = !woke && evening && hasNightSleep(sleeping);
  const nightWake = bedtime && Math.random() < dawnWakeChance(sleeping);
  const through = bedtime && !nightWake;

  let kind: SleepKind = plan.kind;
  let slept: number;
  if (woke) slept = round5(plan.length * 0.1);
  else if (skipped) slept = 0;
  else if (nightWake) {
    kind = 'night';
    slept = round5(lerp(240, 360, Math.random()));
  } else if (through) {
    kind = 'through';
    slept = round5(lerp(info.night[0], info.night[1], Math.random()));
  } else slept = plan.hungry ? plan.length : round5(noise(plan.length));

  const next: Baby = {
    ...sleeping,
    day: baby.day + info.days,
    trained: baby.trained + (woke || skipped ? 0 : 1),
    longest: Math.max(baby.longest, slept),
    lastNap: slept,
  };
  const hungry = !woke && !through && plan.hungry;
  const babyEvents = stage === 'newborn' || stage === 'infant' || stage === 'toddler' || stage === 'preschool';
  const text = woke
    ? pick(WAKE_EVENTS)
    : skipped
      ? pick(SKIP_EVENTS)
      : through
        ? pick(babyEvents ? THROUGH_EVENTS.baby : THROUGH_EVENTS[stage])
        : nightWake
          ? pick(NIGHT_WAKE_EVENTS[stage])
          : kind === 'night'
            ? pick(RESETTLE_EVENTS)
            : nightTime && isGentle(t) && !hasNightSleep(sleeping)
              ? pick(GENTLE_NIGHT_EVENTS)
              : hungry
                ? pick(HUNGRY_EVENTS)
                : nightTime
                  ? pick(NO_NIGHT_EVENTS)
                : babyEvents && Math.random() < 0.5
                  ? pick(t.events)
                  : pick(GENERIC_EVENTS[stage]);
  const newStage = stageOf(next.day) !== stage ? stageOf(next.day) : null;
  return {
    labor,
    text,
    slept,
    kind,
    woke,
    skipped,
    nightWake,
    hungry,
    hundredDay: before100(baby) && !before100(next),
    nightStarted: !hasNightSleep(baby) && hasNightSleep(next),
    newStage,
    baby: next,
    // 며칠이 순삭되는 동안 엄빠는 3시간어치씩 닳아요
    me: decay(me, 180),
  };
}

// ---------- 엄빠 멘탈 붕괴 ----------
/** 잠·밥·씻기 중 하나라도 바닥이면 육아하다 멘탈이 붕괴할 수 있어요 */
export function breakChance(me: Me): number {
  const low = Math.min(me.sleep, me.food, me.clean);
  return low < 10 ? 0.35 : low < 20 ? 0.12 : 0;
}

// ---------- 아이가 없는 틈에 할 일 ----------
export type CareAction = 'sleep' | 'wash' | 'eat';

/** 틈이 이만큼은 있어야 할 수 있어요 (분) */
export const NEED: Record<CareAction, number> = { sleep: 0, wash: 15, eat: 10 };

export interface ActionResult {
  text: string;
  me: Me;
  /** 제대로 했는지 (중간에 끊겼으면 false) */
  ok: boolean;
}

const DAY_NO_SLEEP = ['해가 떴다. 눈부셔서 못 잠', '누우니까 택배 왔다', '배우자 출근 소리에 각성', '누웠는데 갑자기 젖병 소독 생각남'];
const NIGHT_NO_SLEEP = ['새벽 수유 알람이 울렸다', '눈 감자마자 "응애"', '아기 숨소리 확인하느라 못 잠', '잠들 만하니 아기 뒤척임'];
const WASH_FAIL = ['샴푸 거품 상태로 아기 울음 → 그대로 출동', '양치만 겨우 함', '물 틀자마자 "응애"', '세수만 했다. 그것도 한쪽만'];
const EAT_FAIL = ['서서 세 입 흡입', '식은 밥에 물 말아서 마심', '아기 안고 한 손으로 김밥', '젓가락 들자마자 "응애"'];

/** 틈을 써서 나를 돌봐요. 100일 전엔 대부분 실패해요. */
export function selfCare(action: CareAction, minutes: number, baby: Baby, me: Me, through: boolean): ActionResult {
  // 100일 전이라도 아기가 통잠 자는 밤이면 엄빠도 제대로 쉴 수 있어요
  const early = before100(baby) && !through;
  const h = Math.min(minutes, 600) / 60;
  if (action === 'sleep') {
    if (early) {
      const night = isNight(baby.clock);
      const gain = h * 25 * (night ? 0.15 : 0.1);
      return { ok: false, text: pick(night ? NIGHT_NO_SLEEP : DAY_NO_SLEEP), me: { ...me, sleep: clamp(me.sleep + gain) } };
    }
    return { ok: true, text: `${fmtDur(minutes)} 꿀잠! 사람이 된 기분`, me: { ...me, sleep: clamp(me.sleep + h * 25) } };
  }
  if (action === 'wash') {
    const fail = early && Math.random() < 0.7;
    return fail
      ? { ok: false, text: pick(WASH_FAIL), me: { ...me, clean: clamp(me.clean + 12) } }
      : { ok: true, text: '샤워 완료! 물이 이렇게 따뜻했나', me: { ...me, clean: clamp(me.clean + 55) } };
  }
  const fail = early && Math.random() < 0.6;
  return fail
    ? { ok: false, text: pick(EAT_FAIL), me: { ...me, food: clamp(me.food + 15) } }
    : { ok: true, text: '앉아서 따뜻한 밥 먹음. 감동의 눈물', me: { ...me, food: clamp(me.food + 55) } };
}

/** 상태 이름 */
export const LABELS: Record<keyof Me, [string, string, string, string]> = {
  sleep: ['쌩쌩', '피곤', '좀비', '기절 직전'],
  food: ['든든', '출출', '배고픔', '아사 직전'],
  clean: ['뽀송', '찝찝', '꼬질', '냄새 테러'],
};
export const meLabel = (key: keyof Me, v: number) => LABELS[key][v >= 70 ? 0 : v >= 30 ? 1 : v >= 10 ? 2 : 3];

// ---------- 대사 ----------
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** 생일 (나이 +1) */
export const BIRTHDAY_LINES = [
  '생일 축하해! 케이크 촛불은 엄빠가 대신 끔',
  '한 살 더 먹었다. 엄빠 흰머리도 한 가닥 더',
  '"벌써?" 소리가 절로 나온다',
  '사진첩 용량이 또 꽉 찼다',
];

export const BREAK_LINES = [
  '멘탈이 가루가 되었습니다… 소파와 하나가 됩니다',
  '새벽 3시 기상 5연속. 정신이 아득해진다',
  '크레파스 벽화 발견. 정신이 아득해진다',
  '휴대폰 변기 다이빙. 사진첩과 함께 멘탈도 떠났다',
  '배우자에게 "잠깐만 봐줘" 하고 3시간 기절',
];
