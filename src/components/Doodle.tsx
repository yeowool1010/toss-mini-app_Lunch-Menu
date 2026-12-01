/**
 * 일부러 못 그린 그림판 낙서 — 단계마다 막대인간 엄빠 + 소품.
 * 선은 feTurbulence 로 흔들고, 색은 선 밖으로 삐져나오게(살짝 어긋나게) 칠해요.
 */
import { useId, type ReactNode } from 'react';
import type { BabyFace } from '../game/babies';

type Mood = 'cry' | 'tired' | 'happy' | 'blank' | 'dead' | 'pain' | 'angry' | 'sleep';

// 그림판 기본 팔레트 느낌 (탁하게)
const YEL = '#f2d64b';
const RED = '#e2463b';
const BLU = '#7fb2e5';
const BRN = '#a8743f';
const GRN = '#8fc95a';
const GRY = '#bdbdbd';

const T = ({ x, y, s = 16, r = 0, children }: { x: number; y: number; s?: number; r?: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={s} transform={r ? `rotate(${r} ${x} ${y})` : undefined} className="doodle__text">
    {children}
  </text>
);

/** 땀방울 */
const Sweat = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y} q-5 8 0 11 q5 -3 0 -11`} fill={BLU} />;

function Face({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'cry':
      return (
        <>
          <circle cx={74} cy={58} r={2.5} fill="#111" />
          <circle cx={96} cy={58} r={2.5} fill="#111" />
          <path d="M73 63 q-4 14 1 30 M97 63 q4 14 -1 30" stroke={BLU} strokeWidth={4} />
          <ellipse cx={85} cy={77} rx={7} ry={6} fill="#111" />
        </>
      );
    case 'tired':
      return (
        <>
          <path d="M68 57 h11 M91 57 h11" />
          <path d="M69 63 q5 3 9 0 M92 63 q5 3 9 0" strokeWidth={2} />
          <path d="M75 77 q5 -4 10 0 t10 0" />
        </>
      );
    case 'happy':
      return (
        <>
          <path d="M68 60 l5 -6 l5 6 M91 60 l5 -6 l5 6" />
          <path d="M73 70 q12 14 24 0" />
        </>
      );
    case 'sleep':
      return (
        <>
          <path d="M68 57 q5 5 10 0 M91 57 q5 5 10 0" />
          <circle cx={86} cy={76} r={3} />
        </>
      );
    case 'dead':
      return (
        <>
          <path d="M69 52 l9 9 M78 52 l-9 9 M91 52 l9 9 M100 52 l-9 9" />
          <path d="M74 77 q4 -5 8 0 t8 0 t6 0" />
        </>
      );
    case 'pain':
      return (
        <>
          <path d="M68 53 l9 5 l-9 5 M102 53 l-9 5 l9 5" />
          <path d="M73 76 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4" />
        </>
      );
    case 'angry':
      return (
        <>
          <path d="M67 48 l12 6 M103 48 l-12 6" />
          <circle cx={74} cy={59} r={2.5} fill="#111" />
          <circle cx={96} cy={59} r={2.5} fill="#111" />
          <ellipse cx={85} cy={77} rx={9} ry={5} fill="#111" />
        </>
      );
    default:
      return (
        <>
          <circle cx={74} cy={58} r={5} />
          <circle cx={96} cy={58} r={5} />
          <circle cx={75} cy={59} r={1.5} fill="#111" />
          <circle cx={95} cy={57} r={1.5} fill="#111" />
          <path d="M80 77 h10" />
        </>
      );
  }
}

/** 기본 막대인간 (머리 · 몸 · 팔 · 다리). 머리카락은 대충 몇 가닥 */
function Body({ legs }: { legs?: 'squat' }) {
  return (
    <>
      <path d="M86 31 c-20 -1 -33 14 -31 33 c2 18 17 29 33 27 c17 -2 28 -15 26 -32 c-2 -17 -12 -28 -28 -28" />
      <path d="M72 35 q4 -12 10 -6 q2 -11 9 -3 q6 -8 8 4" strokeWidth={3} />
      <path d="M86 92 q-2 26 1 53" />
      <path d="M86 108 q-14 8 -30 22 M86 108 q16 4 34 10" />
      {legs === 'squat' ? (
        <path d="M87 145 l-22 8 l-4 26 M87 145 l20 10 l2 26" />
      ) : (
        <path d="M87 145 q-8 18 -18 37 M87 145 q8 18 16 37" />
      )}
    </>
  );
}

interface Spec {
  mood: Mood;
  legs?: 'squat';
  prop: ReactNode;
}

const SPECS: Spec[] = [
  // 0 응애 초보 엄빠
  { mood: 'cry', prop: <><T x={128} y={40} s={22} r={-8}>응애</T><T x={140} y={64} s={14} r={6}>(본인)</T></> },
  // 1 분유
  {
    mood: 'blank',
    prop: (
      <>
        <rect x={124} y={100} width={18} height={30} fill={BLU} stroke="none" />
        <rect x={120} y={96} width={18} height={32} rx={4} />
        <path d="M122 96 q7 -16 14 0 M121 106 h5 M121 114 h5" />
        <T x={142} y={86} s={15} r={-6}>37.2도?</T>
      </>
    ),
  },
  // 2 기저귀
  {
    mood: 'tired',
    prop: (
      <>
        <path d="M122 115 L170 113 L160 141 Q145 152 131 140 Z" fill={YEL} stroke="none" />
        <path d="M117 111 L166 110 L157 138 Q141 150 127 139 Z" />
        <path d="M137 94 q5 -8 0 -16 M147 94 q5 -8 0 -16 M157 96 q5 -8 0 -16" strokeWidth={2.5} />
        <T x={160} y={170} s={14}>또 쌈</T>
      </>
    ),
  },
  // 3 자장가
  {
    mood: 'sleep',
    prop: (
      <>
        <path d="M132 58 v-26 l16 -4 v26" />
        <ellipse cx={128} cy={59} rx={5} ry={4} fill="#111" />
        <ellipse cx={144} cy={55} rx={5} ry={4} fill="#111" />
        <T x={150} y={90} s={18} r={-10}>zzZ</T>
        <T x={118} y={160} s={13}>4812번째</T>
      </>
    ),
  },
  // 4 스쿼트
  {
    mood: 'pain',
    legs: 'squat',
    prop: (
      <>
        <Sweat x={116} y={44} />
        <Sweat x={52} y={70} />
        <T x={122} y={150} s={15} r={-4}>앉으면 깸</T>
      </>
    ),
  },
  // 5 닌자
  {
    mood: 'blank',
    prop: (
      <>
        <path d="M55 51 h61 v13 h-61 Z" fill="#111" />
        <path d="M56 56 l-18 -6 M56 60 l-16 6" />
        <T x={122} y={46} s={16} r={-6}>살금</T>
        <T x={136} y={70} s={16} r={4}>살금</T>
      </>
    ),
  },
  // 6 이유식
  {
    mood: 'blank',
    prop: (
      <>
        <path d="M122 124 q22 28 48 0 Z" fill={BRN} stroke="none" opacity={0.7} />
        <path d="M118 120 q22 28 48 0 Z" />
        <path d="M150 110 l18 -22" />
        <circle cx={120} cy={176} r={4} fill={BRN} />
        <circle cx={138} cy={183} r={6} fill={BRN} />
        <circle cx={158} cy={175} r={3} fill={BRN} />
        <T x={130} y={88} s={13} r={-8}>3시간 걸림</T>
      </>
    ),
  },
  // 7 식은 커피
  {
    mood: 'tired',
    prop: (
      <>
        <rect x={125} y={106} width={26} height={28} fill={BRN} stroke="none" />
        <path d="M121 102 h27 v29 q-13 6 -27 0 Z" />
        <path d="M148 108 q12 2 0 14" />
        <T x={122} y={88} s={14} r={-6}>미지근</T>
      </>
    ),
  },
  // 8 레고
  {
    mood: 'pain',
    prop: (
      <>
        <rect x={98} y={176} width={20} height={10} fill={RED} />
        <path d="M101 176 v-4 h4 v4 M110 176 v-4 h4 v4" strokeWidth={2.5} />
        <T x={120} y={60} s={22} r={8}>!!!!!</T>
        <T x={126} y={86} s={12}>(소리 안 냄)</T>
      </>
    ),
  },
  // 9 안 돼 래퍼
  {
    mood: 'angry',
    prop: (
      <>
        <path d="M118 30 q30 -18 66 0 q12 18 -6 30 q-22 10 -46 2 l-14 12 l4 -16 q-12 -12 -4 -28" />
        <T x={128} y={46} s={15}>안돼안돼</T>
        <T x={136} y={62} s={13}>안돼안돼</T>
      </>
    ),
  },
  // 10 왜?
  {
    mood: 'dead',
    prop: (
      <>
        <T x={120} y={36} s={18} r={-10}>왜?</T>
        <T x={158} y={52} s={14} r={12}>왜?</T>
        <T x={126} y={74} s={16} r={4}>왜??</T>
        <T x={160} y={96} s={12} r={-6}>왜?</T>
        <T x={8} y={30} s={13} r={-12}>왜?</T>
      </>
    ),
  },
  // 11 TV
  {
    mood: 'blank',
    prop: (
      <>
        <rect x={128} y={94} width={54} height={40} fill={GRY} stroke="none" />
        <path d="M124 90 h55 l1 40 h-56 Z" />
        <path d="M140 90 l-8 -16 M160 90 l10 -18" />
        <T x={130} y={116} s={13}>한편만</T>
      </>
    ),
  },
  // 12 카시트
  {
    mood: 'happy',
    prop: (
      <>
        <path d="M120 150 h70 v-16 l-12 -16 h-34 l-12 16 Z" fill={RED} stroke="none" />
        <path d="M114 146 h70 v-16 l-12 -16 h-34 l-12 16 Z" />
        <circle cx={130} cy={148} r={8} fill="#fff" />
        <circle cx={168} cy={149} r={8} fill="#fff" />
        <T x={130} y={96} s={15} r={-6}>3초컷</T>
      </>
    ),
  },
  // 13 마트 드러눕기
  {
    mood: 'tired',
    prop: (
      <>
        <path d="M122 120 h50 l-6 22 h-38 Z M128 142 l-2 8 M164 142 l2 8" />
        <circle cx={130} cy={178} r={7} />
        <path d="M137 178 h34 M150 178 l-6 -9 M150 178 l6 -9 M171 178 l8 -6 M171 178 l8 6" />
        <path d="M120 162 l-6 -6 M182 166 l6 -6" strokeWidth={2} />
        <T x={130} y={104} s={13}>으아아앙</T>
      </>
    ),
  },
  // 14 공룡
  {
    mood: 'blank',
    prop: (
      <>
        <path d="M126 142 q-4 -30 22 -34 q4 -20 22 -16 q10 6 0 14 q14 16 4 34 Z" fill={GRN} stroke="none" />
        <path d="M122 138 q-4 -30 22 -34 q4 -20 22 -16 q10 6 0 14 q14 16 4 34 Z" />
        <path d="M134 138 v14 M156 138 v14" />
        <circle cx={160} cy={93} r={2} fill="#111" />
        <T x={108} y={176} s={12}>파키케팔로…뭐</T>
      </>
    ),
  },
  // 15 등원
  {
    mood: 'pain',
    prop: (
      <>
        <rect x={126} y={102} width={30} height={36} fill={BLU} stroke="none" />
        <rect x={122} y={98} width={30} height={36} rx={6} />
        <path d="M128 98 q9 -12 18 0" />
        <path d="M164 150 v16 h10 M178 150 v16 h10" />
        <T x={122} y={78} s={18} r={-6}>8:40!!</T>
      </>
    ),
  },
  // 16 만들기 숙제
  {
    mood: 'happy',
    prop: (
      <>
        <circle cx={126} cy={128} r={6} />
        <circle cx={140} cy={134} r={6} />
        <path d="M130 124 l30 -24 M136 130 l26 -18" />
        <path d="M150 150 l8 -16 l8 16 l-18 -10 h20 Z" fill={YEL} />
        <T x={116} y={82} s={13} r={-4}>애가 만듦(아님)</T>
      </>
    ),
  },
  // 17 사춘기
  {
    mood: 'blank',
    prop: (
      <>
        <circle cx={156} cy={118} r={14} />
        <path d="M142 112 q14 -20 28 0" strokeWidth={5} />
        <path d="M156 132 v26 M156 140 l-10 8 M156 140 l10 8 M156 158 l-8 18 M156 158 l8 18" />
        <T x={170} y={98} s={16}>…</T>
        <T x={120} y={58} s={14} r={-6}>"응" "몰라"</T>
      </>
    ),
  },
  // 18 치킨 다리
  {
    mood: 'happy',
    prop: (
      <>
        <path d="M128 116 q-2 -24 20 -22 q18 4 10 24 q-8 10 -22 6 Z" fill={BRN} stroke="none" />
        <path d="M124 112 q-2 -24 20 -22 q18 4 10 24 q-8 10 -22 6 Z" />
        <path d="M132 120 l-12 16 M116 132 a4 4 0 1 0 6 6" />
        <path d="M100 66 q3 10 0 16" stroke={BLU} strokeWidth={3} />
        <T x={132} y={160} s={14} r={-4}>다 먹어…</T>
      </>
    ),
  },
  // 19 용돈 ATM
  {
    mood: 'dead',
    prop: (
      <>
        <rect x={126} y={108} width={44} height={28} fill={GRY} stroke="none" />
        <rect x={121} y={104} width={44} height={28} rx={3} />
        <path d="M121 113 h44" strokeWidth={5} />
        <T x={130} y={88} s={18} r={-8}>잔고 0원</T>
      </>
    ),
  },
  // 20 육아신
  {
    mood: 'happy',
    prop: (
      <>
        <path d="M66 32 l4 -20 l10 12 l6 -16 l7 16 l10 -12 l3 20 Z" fill={YEL} stroke="none" transform="translate(3 3)" />
        <path d="M66 32 l4 -20 l10 12 l6 -16 l7 16 l10 -12 l3 20 Z" />
        <T x={126} y={46} s={20} r={-10}>*</T>
        <T x={40} y={30} s={16} r={10}>*</T>
        <T x={128} y={110} s={18} r={-6}>전설</T>
        <T x={132} y={130} s={12}>(꿈에서)</T>
      </>
    ),
  },
  // 21 학원 셔틀 기사
  {
    mood: 'tired',
    prop: (
      <>
        <path d="M118 150 h74 v-22 l-10 -14 h-52 l-12 14 Z" fill={YEL} stroke="none" />
        <path d="M112 146 h74 v-22 l-10 -14 h-52 l-12 14 Z" />
        <circle cx={128} cy={148} r={7} fill="#fff" />
        <circle cx={170} cy={148} r={7} fill="#fff" />
        <T x={128} y={132} s={12}>학원</T>
        <T x={116} y={92} s={13} r={-6}>피아노→태권도→수학</T>
      </>
    ),
  },
  // 22 방문 노크
  {
    mood: 'blank',
    prop: (
      <>
        <rect x={134} y={60} width={50} height={110} fill={BRN} stroke="none" opacity={0.6} />
        <path d="M130 56 h50 v112 h-50 Z" />
        <circle cx={140} cy={116} r={3} fill="#111" />
        <T x={142} y={86} s={11}>노크</T>
        <T x={98} y={40} s={15} r={-6}>들어가도 돼?</T>
        <T x={150} y={190} s={12}>(거절)</T>
      </>
    ),
  },
  // 23 시험기간 야식
  {
    mood: 'happy',
    prop: (
      <>
        <path d="M124 124 q22 26 46 0 Z" fill={RED} stroke="none" opacity={0.7} />
        <path d="M120 120 q22 26 46 0 Z" />
        <path d="M128 112 q6 -10 0 -18 M142 112 q6 -10 0 -18 M156 112 q6 -10 0 -18" strokeWidth={2.5} />
        <T x={120} y={78} s={14} r={-6}>밤 12시 라면</T>
        <T x={124} y={170} s={12}>(조용히 퇴장)</T>
      </>
    ),
  },
  // 24 새벽 독서실 픽업
  {
    mood: 'tired',
    prop: (
      <>
        <path d="M150 30 a14 14 0 1 0 12 22 a11 11 0 1 1 -12 -22" fill={YEL} />
        <path d="M118 150 h70 v-16 l-12 -16 h-34 l-12 16 Z" fill={GRY} stroke="none" />
        <path d="M112 146 h70 v-16 l-12 -16 h-34 l-12 16 Z" />
        <circle cx={128} cy={148} r={7} fill="#fff" />
        <circle cx={166} cy={149} r={7} fill="#fff" />
        <T x={118} y={96} s={14} r={-4}>새벽 1시</T>
      </>
    ),
  },
  // 25 입시 설명회
  {
    mood: 'dead',
    prop: (
      <>
        <rect x={126} y={98} width={40} height={50} fill={GRY} stroke="none" />
        <path d="M120 94 h40 v50 h-40 Z M126 106 h28 M126 116 h28 M126 126 h20" />
        <path d="M124 154 h44 M126 162 h44 M128 170 h44" />
        <T x={116} y={80} s={14} r={-6}>설명회 자료 30kg</T>
      </>
    ),
  },
  // 26 수능 도시락
  {
    mood: 'happy',
    prop: (
      <>
        <rect x={126} y={110} width={46} height={34} rx={8} fill={BLU} stroke="none" />
        <rect x={120} y={106} width={46} height={34} rx={8} />
        <path d="M120 118 h46 M143 106 v-8 M133 98 h20" />
        <T x={112} y={84} s={14} r={-6}>소화 잘 되는 메뉴</T>
        <T x={130} y={168} s={14}>화이팅!!</T>
      </>
    ),
  },
];

/** level = 낙서 번호 (stages.ts 의 doodle) */
export function Doodle({ level, size = 200, className }: { level: number; size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const spec = SPECS[level] ?? SPECS[0];
  return (
    <svg
      className={`doodle${className ? ` ${className}` : ''}`}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      aria-hidden
      fill="none"
      stroke="#111"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <filter id={`wob${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={level + 3} />
          <feDisplacementMap in="SourceGraphic" scale={5} />
        </filter>
      </defs>
      <g filter={`url(#wob${id})`}>
        <Body legs={spec.legs} />
        <Face mood={spec.mood} />
        {spec.prop}
      </g>
    </svg>
  );
}

/** 결과 팝업용 — 멘탈 붕괴 전용 그림 */
export function BrokenDoodle({ size = 160 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="doodle" viewBox="0 0 200 200" width={size} height={size} aria-hidden fill="none" stroke="#111" strokeWidth={3.5} strokeLinecap="round">
      <defs>
        <filter id={`wob${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves={2} seed={9} />
          <feDisplacementMap in="SourceGraphic" scale={6} />
        </filter>
      </defs>
      <g filter={`url(#wob${id})`}>
        {/* 소파와 하나가 된 엄빠 */}
        <path d="M20 150 h160 v-30 q-10 -10 -20 0 h-120 q-10 -10 -20 0 Z" fill={GRY} />
        <path d="M30 150 v20 M170 150 v20" />
        <path d="M50 122 q30 -14 60 -6 q30 8 50 2" />
        <circle cx={50} cy={110} r={16} />
        <path d="M42 104 l6 6 M48 104 l-6 6 M54 104 l6 6 M60 104 l-6 6" strokeWidth={2.5} />
        <path d="M70 60 q10 -20 20 0 q10 20 20 0 q10 -20 20 0" stroke={RED} />
        <T x={112} y={96} s={18} r={-6}>으어…</T>
      </g>
    </svg>
  );
}

/** 아기 낙서 — 기질마다 얼굴이 달라요 */
export function BabyDoodle({ face, size = 180 }: { face: BabyFace; size?: number }) {
  const id = useId().replace(/:/g, '');
  const eyes: Record<BabyFace, ReactNode> = {
    happy: <path d="M78 92 q6 -8 12 0 M110 92 q6 -8 12 0" />,
    eat: <path d="M78 90 q6 -6 12 0 M110 90 q6 -6 12 0" />,
    angry: (
      <>
        <path d="M76 80 l14 6 M124 80 l-14 6" />
        <circle cx={84} cy={93} r={3} fill="#111" />
        <circle cx={116} cy={93} r={3} fill="#111" />
      </>
    ),
    owl: (
      <>
        <circle cx={84} cy={90} r={11} fill="#fff" />
        <circle cx={116} cy={90} r={11} fill="#fff" />
        <circle cx={86} cy={91} r={4} fill="#111" />
        <circle cx={114} cy={91} r={4} fill="#111" />
      </>
    ),
    scream: <path d="M76 86 l12 6 l-12 6 M124 86 l-12 6 l12 6" />,
    cry: (
      <>
        <path d="M78 90 h12 M110 90 h12" />
        <path d="M82 95 q-4 16 2 30 M118 95 q4 16 -2 30" stroke={BLU} strokeWidth={4} />
      </>
    ),
    spit: (
      <>
        <circle cx={84} cy={90} r={3} fill="#111" />
        <circle cx={116} cy={90} r={3} fill="#111" />
      </>
    ),
    clock: (
      <>
        <circle cx={84} cy={90} r={7} />
        <circle cx={116} cy={90} r={7} />
        <path d="M84 90 v-5 M84 90 h4 M116 90 v-5 M116 90 h4" strokeWidth={2} />
      </>
    ),
    blank: (
      <>
        <circle cx={84} cy={90} r={2.5} fill="#111" />
        <circle cx={116} cy={90} r={2.5} fill="#111" />
      </>
    ),
    cling: (
      <>
        <path d="M78 88 q6 6 12 0 M110 88 q6 6 12 0" />
        <path d="M70 100 q4 3 8 0 M122 100 q4 3 8 0" stroke={RED} strokeWidth={2.5} />
      </>
    ),
  };
  const mouth: Record<BabyFace, ReactNode> = {
    happy: <path d="M88 108 q12 12 24 0" />,
    eat: (
      <>
        <ellipse cx={100} cy={112} rx={9} ry={7} fill="#111" />
        <path d="M128 104 l26 -12 M150 86 q10 0 10 8 q-6 6 -14 2" />
      </>
    ),
    angry: <path d="M90 114 q10 -8 20 0" />,
    owl: <circle cx={100} cy={112} r={3} />,
    scream: (
      <>
        <ellipse cx={100} cy={114} rx={12} ry={10} fill="#111" />
        <path d="M140 80 q8 10 0 20 M150 72 q14 18 0 36 M60 80 q-8 10 0 20 M50 72 q-14 18 0 36" strokeWidth={2.5} />
      </>
    ),
    cry: <ellipse cx={100} cy={113} rx={8} ry={6} fill="#111" />,
    spit: <path d="M100 110 q30 -10 50 20 q6 14 -4 22" stroke={GRN} strokeWidth={5} />,
    clock: <path d="M92 112 h16" />,
    blank: <path d="M94 112 h12" />,
    cling: <path d="M92 110 q8 6 16 0" />,
  };
  return (
    <svg className="doodle" viewBox="0 0 200 200" width={size} height={size} aria-hidden fill="none" stroke="#111" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <filter id={`wob${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={7} />
          <feDisplacementMap in="SourceGraphic" scale={5} />
        </filter>
      </defs>
      <g filter={`url(#wob${id})`}>
        {/* 속싸개 */}
        <path d="M64 130 q-10 40 20 52 q30 8 50 -4 q20 -20 4 -50 Z" fill={YEL} stroke="none" transform="translate(4 3)" />
        <path d="M64 130 q-10 40 20 52 q30 8 50 -4 q20 -20 4 -50 Z" />
        <path d="M70 150 q30 10 64 -6" strokeWidth={2.5} />
        {/* 큰 머리 */}
        <path d="M100 52 c-30 0 -44 22 -42 46 c2 22 20 36 42 35 c24 -1 42 -16 40 -40 c-2 -24 -16 -41 -40 -41" fill="#fff" />
        <path d="M98 52 q-4 -12 6 -14 q2 8 -4 12" strokeWidth={3} />
        <path d="M66 104 q4 3 8 0 M126 104 q4 3 8 0" stroke={RED} strokeWidth={2} />
        {eyes[face]}
        {mouth[face]}
        {face === 'owl' && <path d="M158 40 a14 14 0 1 0 10 22 a11 11 0 1 1 -10 -22" fill={YEL} />}
        {face === 'clock' && <T x={142} y={52} s={16} r={10}>따르릉</T>}
      </g>
    </svg>
  );
}
