/**
 * 앱인토스 SDK 래퍼.
 * 토스 앱 WebView 안에서는 네이티브 브릿지를 쓰고,
 * 일반 브라우저(로컬 개발)에서는 localStorage / Web API로 대체해요.
 */
import { Device, Share, Storage, type HapticFeedbackType } from '@apps-in-toss/web-framework';

declare global {
  interface Window {
    ReactNativeWebView?: unknown;
  }
}

export const isInToss = typeof window !== 'undefined' && window.ReactNativeWebView != null;

const PREFIX = 'baby-forge:';

export const storage = {
  async get<T>(key: string, fallback: T): Promise<T> {
    try {
      const raw = isInToss ? await Storage.getItem(PREFIX + key) : localStorage.getItem(PREFIX + key);
      return raw == null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },
  async set<T>(key: string, value: T): Promise<void> {
    const raw = JSON.stringify(value);
    try {
      if (isInToss) await Storage.setItem(PREFIX + key, raw);
      else localStorage.setItem(PREFIX + key, raw);
    } catch (e) {
      console.warn('[storage] 저장 실패', key, e);
    }
  },
};

export function haptic(type: HapticFeedbackType = 'tickWeak'): void {
  if (isInToss) {
    Device.triggerHaptic({ type }).catch(() => {});
  } else if ('vibrate' in navigator) {
    navigator.vibrate?.(type === 'success' || type === 'confetti' ? [20, 40, 20] : 10);
  }
}

/** 공유 성공 여부가 아니라 "어떤 방식으로 처리했는지"를 돌려줘요. */
export async function shareText(message: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (isInToss) {
      await Share.sendMessage({ message });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ text: message });
      return 'shared';
    }
    await navigator.clipboard.writeText(message);
    return 'copied';
  } catch {
    return 'failed';
  }
}
