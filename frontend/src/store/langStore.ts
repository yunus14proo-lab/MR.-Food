'use client';

import { create } from 'zustand';

import { formatPrice } from '@/lib/format';
import { DEFAULT_LANG, isLang, pickI18n, translate, type Lang } from '@/lib/i18n';
import { storageGet, storageSet } from '@/lib/telegram';

/**
 * Tanlangan til.
 *
 * Telegram CloudStorage'da (mavjud bo'lsa) va localStorage'da saqlanadi —
 * foydalanuvchi ilovani qayta ochganda ham tanlovi saqlanib qoladi.
 * Dastlabki til Telegram interfeysi tilidan taxmin qilinadi.
 */
const LANG_KEY = 'mrfood.lang.v1';

interface LangState {
  hydrated: boolean;
  lang: Lang;

  hydrate: () => Promise<void>;
  setLang: (lang: Lang) => Promise<void>;
  /** Qisqa yozuv: t('cart.total') */
  t: (key: string, vars?: Record<string, string | number>) => string;
}

/** Telegram yoki brauzer tilidan boshlang'ich tilni taxmin qiladi. */
function guessLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  const candidates = [
    (window as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { language_code?: string } } } } }).Telegram
      ?.WebApp?.initDataUnsafe?.user?.language_code,
    window.navigator?.language,
  ];
  for (const candidate of candidates) {
    const code = String(candidate || '').slice(0, 2).toLowerCase();
    if (code === 'ru') return 'ru';
    if (code === 'en') return 'en';
    if (code === 'uz') return 'uz';
  }
  return DEFAULT_LANG;
}

export const useLangStore = create<LangState>((set, get) => ({
  hydrated: false,
  lang: DEFAULT_LANG,

  hydrate: async () => {
    if (get().hydrated) return;
    const saved = await storageGet(LANG_KEY);
    const lang = isLang(saved) ? saved : guessLang();
    set({ hydrated: true, lang });
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  },

  setLang: async (lang) => {
    set({ lang });
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
    await storageSet(LANG_KEY, lang);
  },

  t: (key, vars) => translate(get().lang, key, vars),
}));

/**
 * Komponentlarda qulay bo'lishi uchun:
 *   const { t, lang, money, text } = useT();
 *   t('cart.total')                      -> interfeys matni
 *   money(30000)                         -> "30 000 so'm" / "30 000 сум" / "30 000 UZS"
 *   text(product.name, product.i18n)     -> menyu matni (tarjimasi bo'lsa)
 */
export function useT() {
  const lang = useLangStore((state) => state.lang);
  const t = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  return {
    lang,
    t,
    money: (amount: number, withCurrency = true) => formatPrice(amount, withCurrency, t('common.currency')),
    text: (
      base: string,
      i18n?: { ru?: { name?: string; description?: string }; en?: { name?: string; description?: string } } | null,
      field: 'name' | 'description' = 'name'
    ) => pickI18n(lang, base, i18n as never, field),
  };
}
