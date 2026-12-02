'use client';

import { create } from 'zustand';

import { storageGet, storageSet } from '@/lib/telegram';

/**
 * Onboarding holati Telegram CloudStorage'da (mavjud bo'lsa) va
 * localStorage'da saqlanadi — foydalanuvchi boshqa qurilmada ham
 * onboarding'ni qaytadan ko'rmaydi.
 */
const SEEN_KEY = 'mrfood.onboarding.seen.v1';

interface OnboardingState {
  hydrated: boolean;
  seen: boolean;
  visible: boolean;

  hydrate: () => Promise<void>;
  complete: () => Promise<void>;
  /** Profil/sozlamalardan "Onboarding'ni qayta ko'rish" */
  replay: () => void;
  close: () => void;
}

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  hydrated: false,
  seen: false,
  visible: false,

  hydrate: async () => {
    if (get().hydrated) return;
    const value = await storageGet(SEEN_KEY);
    const seen = value === '1' || value === 'true';
    set({ hydrated: true, seen, visible: !seen });
  },

  complete: async () => {
    set({ seen: true, visible: false });
    await storageSet(SEEN_KEY, '1');
  },

  replay: () => set({ visible: true }),

  close: () => set({ visible: false }),
}));
