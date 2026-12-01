import { useCallback, useEffect, useRef, useState } from 'react';
import { storage } from '../lib/toss';

/**
 * 로컬 저장소(앱인토스 Storage / localStorage)와 동기화되는 state.
 * migrate 를 주면 저장된 값(이전 버전 형식 포함)을 현재 형식으로 바꿔서 읽어요.
 */
export function usePersistentState<T>(key: string, initial: T, migrate?: (raw: unknown) => T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const initialRef = useRef(initial);
  const migrateRef = useRef(migrate);

  useEffect(() => {
    let alive = true;
    storage.get<unknown>(key, initialRef.current).then((raw) => {
      if (!alive) return;
      let v = raw as T;
      if (migrateRef.current) {
        try {
          v = migrateRef.current(raw);
        } catch {
          v = initialRef.current;
        }
      }
      setValue(v);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        void storage.set(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  return [value, update, loaded] as const;
}
