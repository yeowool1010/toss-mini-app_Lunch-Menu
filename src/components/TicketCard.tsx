import type { RecItem } from '../types';

interface Props {
  item: RecItem;
  rank?: number;
  shuffling?: boolean;
  isFavorite: boolean;
  onEat: () => void;
  onToggleFavorite: () => void;
  onExclude: () => void;
  onShare: () => void;
}

const TINTS = ['var(--tomato-soft)', 'var(--mustard-soft)', 'var(--mint-soft)'];

export function TicketCard({ item, rank, shuffling, isFavorite, onEat, onToggleFavorite, onExclude, onShare }: Props) {
  const best = rank === 0;
  return (
    <article className={`ticket${best ? ' ticket--best' : ''}${shuffling ? ' ticket--shuffling' : ''}`}>
      {best && <span className="ticket__stamp">BEST</span>}
      <div className="ticket__top">
        <div className="ticket__plate" style={{ background: TINTS[(rank ?? 0) % TINTS.length] }} aria-hidden>
          {item.emoji}
        </div>
        <div className="ticket__info">
          <p className="ticket__meta">
            {item.categoryLabel}
            {item.priceText && ` · ${item.priceText}`}
            {item.source === 'ai' && <span className="ai-badge">AI</span>}
          </p>
          <h2 className="ticket__name">{item.name}</h2>
          {!shuffling && <p className="ticket__desc">{item.description}</p>}
        </div>
      </div>

      {!shuffling && (
        <>
          {item.reason && <p className="ticket__reason">{item.reason}</p>}
          {item.tagLabels.length > 0 && (
            <div className="ticket__tags">
              {item.tagLabels.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
          )}
          <div className="ticket__perf" aria-hidden />
          <div className="ticket__actions">
            <button type="button" className="btn btn--ink btn--sm" onClick={onEat}>
              {item.kind === 'meal' ? '이걸로 먹을래요' : '이거 먹을래요'}
            </button>
            <button
              type="button"
              className={`round-btn${isFavorite ? ' round-btn--on' : ''}`}
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? '찜 해제' : '찜하기'}
            >
              {isFavorite ? '♥' : '♡'}
            </button>
            <button type="button" className="round-btn" onClick={onShare} aria-label="공유하기">
              ↗
            </button>
            <button type="button" className="round-btn" onClick={onExclude} aria-label="이 메뉴 다시 추천하지 않기">
              ✕
            </button>
          </div>
        </>
      )}
    </article>
  );
}
