import { useState } from 'react';
import { MODE_LABEL } from '../data/labels';
import type { Settings, Snapshot } from '../types';

interface Props {
  favorites: Snapshot[];
  excluded: Snapshot[];
  settings: Settings;
  onRemoveFavorite: (id: string) => void;
  onUnexclude: (id: string) => void;
  onSettingsChange: (s: Settings) => void;
  onReset: () => void;
}

const AVOID_OPTIONS = [0, 1, 2, 3, 5, 7];

export function MyPage({ favorites, excluded, settings, onRemoveFavorite, onUnexclude, onSettingsChange, onReset }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="page">
      <h1 className="page__title">내 입맛</h1>

      <section className="panel">
        <h2 className="panel__title">
          ♥ 찜한 메뉴 <span className="count">{favorites.length}</span>
        </h2>
        <p className="small">찜한 메뉴는 AI가 취향으로 참고하고, 랜덤 추천에서는 두 배 더 자주 나와요.</p>
        {favorites.length === 0 ? (
          <p className="muted">추천 카드에서 ♡를 눌러 찜해보세요.</p>
        ) : (
          <ul className="list">
            {favorites.map((m) => (
              <li key={m.id} className="list__item">
                <span className="list__emoji">{m.emoji}</span>
                <span className="list__body">
                  <strong>{m.name}</strong>
                  <span className="muted">
                    {MODE_LABEL[m.kind]} · {m.categoryLabel}
                  </span>
                </span>
                <button type="button" className="text-btn" onClick={() => onRemoveFavorite(m.id)}>
                  해제
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2 className="panel__title">
          ✕ 안 먹는 메뉴 <span className="count">{excluded.length}</span>
        </h2>
        {excluded.length === 0 ? (
          <p className="muted">추천 카드에서 ✕를 누르면 다시 추천하지 않아요.</p>
        ) : (
          <>
            <p className="small">누르면 다시 추천 목록에 넣어요.</p>
            <div className="chips">
              {excluded.map((m) => (
                <button key={m.id} type="button" className="chip" onClick={() => onUnexclude(m.id)}>
                  {m.emoji} {m.name} ✕
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="panel">
        <h2 className="panel__title">⚙ 추천 설정</h2>
        <p className="small">최근에 먹은 메뉴는 추천에서 빼기</p>
        <div className="chips">
          {AVOID_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              className={`chip${settings.avoidRecentDays === d ? ' chip--on' : ''}`}
              aria-pressed={settings.avoidRecentDays === d}
              onClick={() => onSettingsChange({ ...settings, avoidRecentDays: d })}
            >
              {d === 0 ? '안 함' : `${d}일`}
            </button>
          ))}
        </div>
      </section>

      {confirming ? (
        <div className="panel confirm">
          <p>먹은 기록, 찜, 안 먹는 메뉴가 모두 지워져요.</p>
          <div className="confirm__row">
            <button type="button" className="btn btn--ghost" onClick={() => setConfirming(false)}>
              취소
            </button>
            <button
              type="button"
              className="btn btn--tomato"
              onClick={() => {
                onReset();
                setConfirming(false);
              }}
            >
              초기화
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="text-btn text-btn--danger" onClick={() => setConfirming(true)}>
          모든 기록 초기화
        </button>
      )}
    </div>
  );
}
