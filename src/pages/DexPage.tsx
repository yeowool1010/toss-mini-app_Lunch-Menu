import { useState } from 'react';
import { Doodle } from '../components/Doodle';
import { getTemperament } from '../game/babies';
import { STAGE_INFO, ageYears, fmtAge, stageOf, type GameState } from '../game/rules';
import { STAGES } from '../game/stages';

interface Props {
  game: GameState;
  onReset: () => void;
}

/** 0살 ~ 20살 나이별 엄빠 칭호 도감 */
const SCHOOL = (age: number) => (age < 7 ? '' : age <= 12 ? ` · 초${age - 6}` : age <= 15 ? ` · 중${age - 12}` : age <= 18 ? ` · 고${age - 15}` : ' · 성인');

export function DexPage({ game, onReset }: Props) {
  const [confirming, setConfirming] = useState(false);
  const { stats } = game;
  const age = game.baby ? ageYears(game.baby.day) : -1;

  return (
    <div className="page">
      <header className="title title--small">
        <h1>육아 도감</h1>
        <p className="title__sub">
          {game.best + 1} / {STAGES.length} 해금 · 0살부터 20살까지 엄빠의 진화
        </p>
      </header>

      {game.baby && (
        <p className="dex__baby">
          우리 아이: <b>{getTemperament(game.baby.temperament).name}</b> · {STAGE_INFO[stageOf(game.baby.day)].label} · {fmtAge(game.baby.day)}
        </p>
      )}

      <section className="stats">
        <div>
          <b>{stats.labors.toLocaleString()}</b>
          <span>강화(육아)</span>
        </div>
        <div>
          <b>{stats.throughs.toLocaleString()}</b>
          <span>통잠</span>
        </div>
        <div>
          <b>{stats.broken.toLocaleString()}</b>
          <span>멘탈 붕괴</span>
        </div>
        <div>
          <b>{game.best}살</b>
          <span>최고 나이</span>
        </div>
        <div>
          <b>{game.babies.toLocaleString()}</b>
          <span>키운 아이</span>
        </div>
        <div>
          <b>{stats.naps.toLocaleString()}</b>
          <span>엄빠 꿀잠</span>
        </div>
        <div>
          <b>{stats.showers.toLocaleString()}</b>
          <span>샤워 성공</span>
        </div>
        <div>
          <b>{stats.meals.toLocaleString()}</b>
          <span>앉아서 밥</span>
        </div>
      </section>

      <ol className="dex">
        {STAGES.map((s) => {
          const open = s.level <= game.best;
          const here = s.level === age;
          return (
            <li key={s.level} className={`dex__item${open ? '' : ' dex__item--locked'}${here ? ' dex__item--here' : ''}`}>
              <span className="dex__lv">
                {s.level}살
                <small>{SCHOOL(s.level).replace(' · ', '')}</small>
              </span>
              {open ? <Doodle level={s.doodle} size={64} className="dex__doodle" /> : <span className="dex__locked">?</span>}
              <div className="dex__body">
                <b>
                  {open ? s.title : '???'}
                  {here && <span className="dex__here">현재</span>}
                </b>
                <p>{open ? s.desc : `아이가 ${s.level}살이 되면 공개. 아직은 상상도 못 할 고통`}</p>
                {open && <span className="dex__stat">{s.stat}</span>}
              </div>
            </li>
          );
        })}
      </ol>

      <section className="danger">
        {confirming ? (
          <>
            <p>정말 처음부터 할까요? 아이, 도감, 기록이 전부 사라져요. (아이는 그대로 안 자요)</p>
            <div className="danger__btns">
              <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)}>
                취소
              </button>
              <button
                type="button"
                className="btn btn--boom"
                onClick={() => {
                  setConfirming(false);
                  onReset();
                }}
              >
                전부 초기화
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="danger__open" onClick={() => setConfirming(true)}>
            게임 처음부터 하기
          </button>
        )}
      </section>
    </div>
  );
}
