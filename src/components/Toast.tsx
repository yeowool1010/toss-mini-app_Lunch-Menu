import { useEffect } from 'react';

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 1800);
    return () => clearTimeout(t);
  }, [message, onDone]);

  return (
    <div className={`toast${message ? ' toast--show' : ''}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
