/**
 * Telegram WebApp SDK ustidan yupqa, xavfsiz qobiq.
 *
 * Telegram tashqarisida (oddiy brauzerda) hamma funksiya jim ishlaydi —
 * shuning uchun ilovani localhost'da ham normal sinash mumkin.
 */

export interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

type HapticStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type NotificationType = 'error' | 'success' | 'warning';

interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: { user?: TelegramUser; start_param?: string };
  colorScheme?: 'light' | 'dark';
  themeParams?: Record<string, string>;
  viewportStableHeight?: number;
  isExpanded?: boolean;
  platform?: string;
  version?: string;
  ready: () => void;
  expand: () => void;
  close: () => void;
  isVersionAtLeast?: (version: string) => boolean;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  enableClosingConfirmation?: () => void;
  disableVerticalSwipes?: () => void;
  onEvent?: (event: string, handler: () => void) => void;
  offEvent?: (event: string, handler: () => void) => void;
  HapticFeedback?: {
    impactOccurred: (style: HapticStyle) => void;
    notificationOccurred: (type: NotificationType) => void;
    selectionChanged: () => void;
  };
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (handler: () => void) => void;
    offClick: (handler: () => void) => void;
  };
  MainButton?: {
    setText: (text: string) => void;
    show: () => void;
    hide: () => void;
    enable: () => void;
    disable: () => void;
    showProgress: (leaveActive?: boolean) => void;
    hideProgress: () => void;
    onClick: (handler: () => void) => void;
    offClick: (handler: () => void) => void;
  };
  CloudStorage?: {
    setItem: (key: string, value: string, callback?: (error: unknown, ok?: boolean) => void) => void;
    getItem: (key: string, callback: (error: unknown, value?: string) => void) => void;
    removeItem: (key: string, callback?: (error: unknown, ok?: boolean) => void) => void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export function getWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

export function isTelegramEnv(): boolean {
  const app = getWebApp();
  return Boolean(app && app.initData !== undefined && app.platform !== 'unknown');
}

/** Ilova yuklanganda bir marta chaqiriladi. */
export function initTelegram(): { isTelegram: boolean; colorScheme: 'light' | 'dark' } {
  const app = getWebApp();
  if (!app) return { isTelegram: false, colorScheme: 'light' };

  try {
    app.ready();
    app.expand();
    app.enableClosingConfirmation?.();
    app.disableVerticalSwipes?.();
    app.setHeaderColor?.(app.colorScheme === 'dark' ? '#120b0f' : '#fff8f3');
    app.setBackgroundColor?.(app.colorScheme === 'dark' ? '#120b0f' : '#fff8f3');
  } catch {
    /* eski Telegram versiyalari — jim o'tamiz */
  }

  return { isTelegram: true, colorScheme: app.colorScheme === 'dark' ? 'dark' : 'light' };
}

export function getTelegramUser(): TelegramUser | null {
  return getWebApp()?.initDataUnsafe?.user ?? null;
}

export function getInitData(): string {
  return getWebApp()?.initData ?? '';
}

export function getStartParam(): string | null {
  return getWebApp()?.initDataUnsafe?.start_param ?? null;
}

/* ------------------------------- Haptics ------------------------------- */

export function hapticImpact(style: HapticStyle = 'light') {
  try {
    getWebApp()?.HapticFeedback?.impactOccurred(style);
  } catch {
    /* ignore */
  }
}

export function hapticNotify(type: NotificationType = 'success') {
  try {
    getWebApp()?.HapticFeedback?.notificationOccurred(type);
  } catch {
    /* ignore */
  }
}

export function hapticSelection() {
  try {
    getWebApp()?.HapticFeedback?.selectionChanged();
  } catch {
    /* ignore */
  }
}

/* ----------------------------- BackButton ----------------------------- */

export function showBackButton(handler: () => void): () => void {
  const app = getWebApp();
  const button = app?.BackButton;
  if (!button) return () => undefined;

  try {
    button.onClick(handler);
    button.show();
  } catch {
    return () => undefined;
  }

  return () => {
    try {
      button.offClick(handler);
      button.hide();
    } catch {
      /* ignore */
    }
  };
}

/* ---------------------------- CloudStorage ---------------------------- */

/**
 * CloudStorage faqat Telegram 6.9+ da mavjud. Eski versiyalarda SDK
 * konsolga xato yozadi, shuning uchun oldindan tekshiramiz.
 */
function getCloudStorage() {
  const app = getWebApp();
  if (!app?.CloudStorage) return null;
  if (app.isVersionAtLeast && !app.isVersionAtLeast('6.9')) return null;
  return app.CloudStorage;
}

/**
 * Telegram CloudStorage (mavjud bo'lsa) yoki localStorage.
 * Onboarding holati shu yerda saqlanadi.
 */
export async function storageGet(key: string): Promise<string | null> {
  const cloud = getCloudStorage();

  if (cloud) {
    const fromCloud = await new Promise<string | null>((resolve) => {
      let settled = false;
      const done = (value: string | null) => {
        if (!settled) {
          settled = true;
          resolve(value);
        }
      };
      try {
        cloud.getItem(key, (error, value) => done(error ? null : (value ?? null)));
      } catch {
        done(null);
      }
      // Telegram callback qaytmasa — 1.2s dan keyin localStorage'ga o'tamiz
      setTimeout(() => done(null), 1200);
    });

    if (fromCloud !== null) return fromCloud;
  }

  try {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function storageSet(key: string, value: string): Promise<void> {
  const cloud = getCloudStorage();

  if (cloud) {
    try {
      cloud.setItem(key, value);
    } catch {
      /* ignore */
    }
  }

  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export async function storageRemove(key: string): Promise<void> {
  const cloud = getCloudStorage();

  if (cloud) {
    try {
      cloud.removeItem(key);
    } catch {
      /* ignore */
    }
  }

  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
