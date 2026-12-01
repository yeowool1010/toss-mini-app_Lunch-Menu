import { useState } from 'react';
import { BabyDoodle } from '../components/Doodle';
import { NEVER, rollTemperament, stars, type Temperament } from '../game/babies';
import { haptic } from '../lib/toss';

interface Props {
  /** 몇 번째 아기인지 (1 = 첫째) */
  order: number;
  onStart: (t: Temperament) => void;
}

const ORDER_NAME = ['첫째', '둘째', '셋째', '넷째', '다섯째'];

/** 처음 시작 / 2회차 — 화면을 탭하면 아기가 태어나고, 기질이 랜덤으로 정해져요. */
export function BirthPage({ order, onStart }: Props) {
  const [phase, setPhase] = useState<'wait' | 'labor' | 'born'>('wait');
  const [baby, setBaby] = useState<Temperament | null>(null);
  const name = ORDER_NAME[order - 1] ?? `${order}째`;

  const deliver = () => {
    if (phase !== 'wait') return;
    setPhase('labor');
    haptic('tickMedium');
    window.setTimeout(() => haptic('tickMedium'), 300);
    window.setTimeout(() => {
      setBaby(rollTemperament());
      setPhase('born');
      haptic('confetti');
    }, 1200);
  };

  if (phase !== 'born' || !baby) {
    return (
      <div
        className="birth birth--wait"
        role="button"
        tabIndex={0}
        onClick={deliver}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && deliver()}
      >
        <p className="birth__hint">{phase === 'wait' ? `${name}가 곧 태어나요` : '으아아앙…!!'}</p>
        <div className={`birth__bundle${phase === 'labor' ? ' birth__bundle--shake' : ''}`}>
          <BabyDoodle face="blank" size={200} />
        </div>
        <p className="birth__tap">{phase === 'wait' ? '화면을 탭하세요' : '출산 중…'}</p>
        <p className="birth__small">(기질은 랜덤입니다. 환불 불가)</p>
      </div>
    );
  }

  return (
    <div className="birth">
      <div className="birth__stamp">응애!!! {name}가 태어났다!</div>
      <BabyDoodle face={baby.face} size={200} />
      <div className="temper">
        <p className="temper__label">이번 아기의 기질</p>
        <h1 className="temper__name">{baby.name}</h1>
        <p className="temper__tag">"{baby.tagline}"</p>
        <div className="temper__stats">
          <span>먹기 {stars(baby.eat)}</span>
          <span>자기 {stars(baby.sleep)}</span>
        </div>
        <ul className="temper__fx">
          {baby.effects.map((e) => (
            <li key={e}>{e}</li>
          ))}
          <li>
            {baby.through >= NEVER
              ? '밤잠(통잠): 돌 지나서야 생김 (꿈 깨세요)'
              : baby.through < 100
                ? `밤잠(통잠): 순해서 생후 ${baby.through}일부터! (그 전엔 천사도 배고파서 4시간마다 한 번 깸)`
                : '밤잠(통잠): 생후 100일부터'}
          </li>
          {baby.through < NEVER && <li>그래도 가끔 새벽에 깰 확률 {Math.round((1 - baby.throughRate) * 40)}%</li>}
        </ul>
      </div>
      <button
        type="button"
        className="btn btn--forge birth__go"
        onClick={() => {
          haptic('success');
          onStart(baby);
        }}
      >
        이 아기랑 육아 시작
        <small>처음엔 한 번에 1시간씩 쪽잠 자요</small>
      </button>
    </div>
  );
}
