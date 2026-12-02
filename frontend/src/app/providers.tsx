'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { ProductSheet } from '@/components/catalog/ProductSheet';
import { StickyCartBar } from '@/components/cart/StickyCartBar';
import { StoryViewer } from '@/components/home/Stories';
import { BottomNav } from '@/components/layout/BottomNav';
import { Footer } from '@/components/layout/Footer';
import { TopBar } from '@/components/layout/TopBar';
import { OnboardingOverlay } from '@/components/onboarding/OnboardingOverlay';
import { ToastHost } from '@/components/ui/Toast';
import { initTelegram } from '@/lib/telegram';
import { useLangStore } from '@/store/langStore';
import { useMenuStore } from '@/store/menuStore';
import { useOnboardingStore } from '@/store/onboardingStore';

/**
 * Ilova qobig'i: Telegram SDK init, mavzu (light/dark), menyuni yuklash,
 * onboarding holatini tiklash va global qatlamlar (sheet, stories, toast).
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const loadMenu = useMenuStore((state) => state.load);
  const hydrateOnboarding = useOnboardingStore((state) => state.hydrate);
  const hydrateLang = useLangStore((state) => state.hydrate);

  // Admin panel — mijoz qobig'isiz (onboarding, savat paneli, pastki menyu yo'q)
  const isAdmin = (pathname || '').startsWith('/admin');

  useEffect(() => {
    const { colorScheme } = initTelegram();
    document.documentElement.classList.toggle('dark', colorScheme === 'dark');

    void hydrateLang();

    if (isAdmin) return;
    void loadMenu();
    void hydrateOnboarding();
  }, [loadMenu, hydrateOnboarding, hydrateLang, isAdmin]);

  if (isAdmin) {
    return (
      <>
        {children}
        <ToastHost />
      </>
    );
  }

  return (
    <>
      <div className="mx-auto min-h-screen w-full max-w-lg pb-[150px]">
        <TopBar />
        <main className="px-4">{children}</main>
        {/* Mualliflik havolasi — barcha kontentdan keyin, eng pastda */}
        <Footer />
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
