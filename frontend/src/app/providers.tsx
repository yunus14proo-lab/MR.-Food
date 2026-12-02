'use client';

import { useEffect } from 'react';

import { ProductSheet } from '@/components/catalog/ProductSheet';
import { StickyCartBar } from '@/components/cart/StickyCartBar';
import { StoryViewer } from '@/components/home/Stories';
import { BottomNav } from '@/components/layout/BottomNav';
import { TopBar } from '@/components/layout/TopBar';
import { OnboardingOverlay } from '@/components/onboarding/OnboardingOverlay';
import { ToastHost } from '@/components/ui/Toast';
import { initTelegram } from '@/lib/telegram';
import { useMenuStore } from '@/store/menuStore';
import { useOnboardingStore } from '@/store/onboardingStore';

/**
 * Ilova qobig'i: Telegram SDK init, mavzu (light/dark), menyuni yuklash,
 * onboarding holatini tiklash va global qatlamlar (sheet, stories, toast).
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  const loadMenu = useMenuStore((state) => state.load);
  const hydrateOnboarding = useOnboardingStore((state) => state.hydrate);

  useEffect(() => {
    const { colorScheme } = initTelegram();
    document.documentElement.classList.toggle('dark', colorScheme === 'dark');

    void loadMenu();
    void hydrateOnboarding();
  }, [loadMenu, hydrateOnboarding]);

  return (
    <>
      <div className="mx-auto min-h-screen w-full max-w-lg pb-[150px]">
        <TopBar />
        <main className="px-4">{children}</main>
      </div>

      <StickyCartBar />
      <BottomNav />

      <ProductSheet />
      <StoryViewer />
      <OnboardingOverlay />
      <ToastHost />
    </>
  );
}
