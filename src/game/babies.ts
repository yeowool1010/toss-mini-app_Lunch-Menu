/** 아기 기질 — 태어날 때 랜덤으로 정해지고, 육아 시뮬레이션 전체에 적용돼요. */
export type BabyFace = 'happy' | 'eat' | 'angry' | 'owl' | 'scream' | 'cry' | 'spit' | 'clock' | 'blank' | 'cling';

export interface Temperament {
  id: string;
  name: string;
  /** 태어날 때 한마디 */
  tagline: string;
  /** 잘 먹음 / 잘 잠 (0~3) — 카드에 표시 */
  eat: number;
  sleep: number;
  face: BabyFace;
  /** 뽑힐 확률 가중치 */
  weight: number;

  // ---- 시뮬레이션 효과 ----
  /** 한 번에 자는 시간 배율 */
  sleepMul: number;
  /** 낮(07~21시)·밤에 잠들 때 추가 배율 */
  dayMul?: number;
  nightMul?: number;
  /** 한 번에 자는 최대 시간(분) */
  maxNap: number;
  /** 이 생후 일수부터 밤잠(=통잠)이 생겨요 (기본 100일, 순한 아기만 60일, 버릇 있는 아기는 NEVER = 돌 지나서) */
  through: number;
  /** 밤잠(통잠)을 얼마나 잘 지키는지 — 새벽에 깰 확률 = (1 - 이 값) × 40% (100일 전 ×1.5, 걸음마 ×0.7, 유아 ×0.5) */
  throughRate: number;
  /** 수면 훈련 효과 배율 (재울수록 늘어나는 정도) */
  trainMul: number;
  /** 재우기 실패 확률 (눕히자마자 깸) */
  wakeChance: number;
  /** 강화 성공률 / 멘붕 확률 보정 (%p) */
  successAdj: number;
  breakAdj: number;
  /** 카드에 보여줄 효과 설명 */
  effects: string[];
  /** 이 아기 전용 육아 노동 대사 */
  events: string[];
}

/** 통잠을 영원히 못 하는 기질 */
export const NEVER = 9999;

export const TEMPERAMENTS: Temperament[] = [
  {
    id: 'angel',
    name: '전생에 나라 구한 천사',
    tagline: '잘 먹고 잘 잔다. 이게… 실화…?',
    eat: 3,
    sleep: 3,
    face: 'happy',
    weight: 4,
    sleepMul: 1.4,
    maxNap: 720,
    through: 60,
    throughRate: 0.9,
    trainMul: 1.3,
    wakeChance: 0.03,
    successAdj: 5,
    breakAdj: -3,
    effects: ['한 번에 오래 잠', '강화 성공률 +5%', '멘붕 확률 -3%'],
    events: ['눕혔더니 그냥 잠. 엄빠가 더 당황함', '분유 먹고 트림하고 잠. 교과서 그 자체', '단톡방에 자랑했다가 친구 잃음'],
  },
  {
    id: 'mukbang',
    name: '먹방 유튜버',
    tagline: '먹는 건 1등, 자는 건 꼴등',
    eat: 3,
    sleep: 1,
    face: 'eat',
    weight: 10,
    sleepMul: 0.7,
    maxNap: 420,
    through: 100,
    throughRate: 0.8,
    trainMul: 1,
    wakeChance: 0.12,
    successAdj: 4,
    breakAdj: 0,
    effects: ['쪽잠 위주 (수면 ×0.7)', '배불러서 기분 좋음: 강화 성공률 +4%'],
    events: ['자다 깨서 "냠냠" 요구. 2차 먹방 시작', '분유 원샷 후 다음 병 대기', '배고파서 깼다. 배불러도 깼다'],
  },
  {
    id: 'hunger',
    name: '단식 투쟁가',
    tagline: '안 먹고 안 잔다. 요구 사항은 불명',
    eat: 0,
    sleep: 0,
    face: 'angry',
    weight: 8,
    sleepMul: 0.6,
    maxNap: 360,
    through: 100,
    throughRate: 0.5,
    trainMul: 0.8,
    wakeChance: 0.2,
    successAdj: -5,
    breakAdj: 4,
    effects: ['하드 모드', '수면 ×0.6, 재우기 실패 잦음', '강화 성공률 -5%, 멘붕 +4%'],
    events: ['젖병을 거부했다. 숟가락도 거부했다', '협상 결렬. 아기 측 성명 발표 "응애"', '3시간 투쟁 끝에 5분 잠'],
  },
  {
    id: 'owl',
    name: '낮밤 바뀐 올빼미',
    tagline: '잘 자긴 하는데… 낮에만',
    eat: 2,
    sleep: 2,
    face: 'owl',
    weight: 10,
    sleepMul: 1,
    dayMul: 1.7,
    nightMul: 0.3,
    maxNap: 600,
    through: NEVER,
    throughRate: 0,
    trainMul: 1,
    wakeChance: 0.05,
    successAdj: 0,
    breakAdj: 2,
    effects: ['낮잠은 길게 (×1.7)', '밤잠은 거의 없음 (×0.3)', '새벽 파티로 멘붕 +2%'],
    events: ['새벽 3시, 아기 눈이 초롱초롱', '해가 뜨자 기절하듯 잠', '밤새 옹알이 콘서트 개최'],
  },
  {
    id: 'dolphin',
    name: '돌고래 소프라노',
    tagline: '고음 불가? 이 아기 사전엔 없다',
    eat: 2,
    sleep: 2,
    face: 'scream',
    weight: 10,
    sleepMul: 1,
    maxNap: 600,
    through: 100,
    throughRate: 0.7,
    trainMul: 1,
    wakeChance: 0.1,
    successAdj: 0,
    breakAdj: 6,
    effects: ['수면은 평범', '고막 데미지: 멘붕 확률 +6%'],
    events: ['자다가 돌고래 소리. 옆집에서 연락 옴', '울음 데시벨이 비행기 이륙 수준', '노래 불러줬더니 더 높은 음으로 받아침'],
  },
  {
    id: 'sensor',
    name: '등 센서 탑재형',
    tagline: '품에선 천사, 바닥에선 악마',
    eat: 2,
    sleep: 1,
    face: 'cry',
    weight: 10,
    sleepMul: 1.1,
    maxNap: 540,
    through: 100,
    throughRate: 0.65,
    trainMul: 0.9,
    wakeChance: 0.3,
    successAdj: 0,
    breakAdj: 2,
    effects: ['재우기 실패 30% (눕히면 깸)', '성공하면 오래 잠 (×1.1)'],
    events: ['눕히는 순간 0.1초 만에 기상', '착지 각도 3도 틀려서 실패', '안고 있으면 꿀잠. 팔이 사라졌다'],
  },
  {
    id: 'sensitive',
    name: '예민 보스',
    tagline: '숨소리도 소음으로 간주합니다',
    eat: 1,
    sleep: 1,
    face: 'blank',
    weight: 9,
    sleepMul: 0.8,
    maxNap: 480,
    through: 100,
    throughRate: 0.55,
    trainMul: 1,
    wakeChance: 0.22,
    successAdj: -2,
    breakAdj: 3,
    effects: ['작은 소리에도 깸 (실패 22%)', '수면 ×0.8', '강화 성공률 -2%, 멘붕 +3%'],
    events: ['냉장고 소리에 기상', '엄빠 눈 깜빡이는 소리에 기상', '택배 기사님 발소리에 기상(1층)'],
  },
  {
    id: 'clock',
    name: '인간 알람시계',
    tagline: '정확히 2시간마다 깹니다. 1분 오차 없음',
    eat: 2,
    sleep: 1,
    face: 'clock',
    weight: 8,
    sleepMul: 1,
    maxNap: 120,
    through: NEVER,
    throughRate: 0,
    trainMul: 1,
    wakeChance: 0,
    successAdj: 8,
    breakAdj: 0,
    effects: ['한 번에 최대 2시간만 잠', '재우기는 절대 실패 안 함', '계획 세우기 좋음: 강화 성공률 +8%'],
    events: ['2시간 정각, 칼같이 기상', '스위스 시계보다 정확하다', '알람 맞출 필요가 없어짐'],
  },
  {
    id: 'fountain',
    name: '분수토 아티스트',
    tagline: '먹은 만큼 돌려드립니다 (포물선으로)',
    eat: 3,
    sleep: 2,
    face: 'spit',
    weight: 8,
    sleepMul: 1.1,
    maxNap: 600,
    through: 100,
    throughRate: 0.75,
    trainMul: 1,
    wakeChance: 0.1,
    successAdj: -3,
    breakAdj: 2,
    effects: ['수면 ×1.1', '빨래 폭탄: 강화 성공률 -3%, 멘붕 +2%'],
    events: ['트림 대신 분수쇼. 소파 사망', '엄빠 어깨에 작품 남김', '옷 갈아입히자마자 2차 공연'],
  },
  {
    id: 'cling',
    name: '엄빠 껌딱지',
    tagline: '1cm라도 떨어지면 세상 무너짐',
    eat: 2,
    sleep: 2,
    face: 'cling',
    weight: 10,
    sleepMul: 1.2,
    maxNap: 600,
    through: 100,
    throughRate: 0.7,
    trainMul: 1.1,
    wakeChance: 0.15,
    successAdj: 2,
    breakAdj: 3,
    effects: ['같이 누우면 잘 잠 (×1.2)', '사랑 충전: 성공률 +2%', '화장실도 못 감: 멘붕 +3%'],
    events: ['화장실 가려다 들킴. 재우기 처음부터', '엄빠 옷자락 쥐고 잠. 탈출 불가', '옆에 누웠더니 엄빠가 먼저 잠'],
  },
  {
    id: 'zen',
    name: '무념무상 감자',
    tagline: '울지도 웃지도 않는다. 그냥 감자',
    eat: 2,
    sleep: 2,
    face: 'blank',
    weight: 10,
    sleepMul: 1,
    maxNap: 660,
    through: 60,
    throughRate: 0.85,
    trainMul: 1,
    wakeChance: 0.06,
    successAdj: 0,
    breakAdj: -2,
    effects: ['모든 게 평범', '평화로움: 멘붕 확률 -2%'],
    events: ['감자처럼 누워 있다가 잠', '무표정으로 천장 보다가 잠', '울어야 할 타이밍에 그냥 잠'],
  },
];

export function getTemperament(id: string | undefined): Temperament {
  return TEMPERAMENTS.find((t) => t.id === id) ?? TEMPERAMENTS[TEMPERAMENTS.length - 1];
}

export function rollTemperament(): Temperament {
  const total = TEMPERAMENTS.reduce((s, t) => s + t.weight, 0);
  let r = Math.random() * total;
  for (const t of TEMPERAMENTS) {
    r -= t.weight;
    if (r < 0) return t;
  }
  return TEMPERAMENTS[0];
}

/** 별점 표시 ★★☆ */
export const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
