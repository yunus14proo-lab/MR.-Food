'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useMounted } from '@/hooks';
import { cn } from '@/lib/cn';
import { hapticSelection } from '@/lib/telegram';
import { selectItemsCount, useCartStore } from '@/store/cartStore';
import { useT } from '@/store/langStore';

const TABS = [
  { href: '/', labelKey: 'nav.home', icon: '🏠' },
  { href: '/catalog', labelKey: 'nav.catalog', icon: '🍕' },
  { href: '/cart', labelKey: 'nav.cart', icon: '🛒' },
  { href: '/profile', labelKey: 'nav.profile', icon: '👤' },
];

export function BottomNav() {
  const pathname = usePathname();
  const mounted = useMounted();
  const count = useCartStore(selectItemsCount);
  const { t } = useT();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.5rem)]">
      <div className="glass-strong mx-auto flex max-w-lg items-center justify-between gap-1 rounded-4xl p-1.5 shadow-glass">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => hapticSelection()}
              className={cn(
                'press relative flex flex-1 flex-col items-center gap-0.5 rounded-3xl py-2 text-[11px] font-semibold transition-colors',
                active ? 'bg-gradient-to-br from-flame-500 to-brand-600 text-white shadow-lift' : 'text-muted',
              )}
            >
              <span className="text-[18px] leading-none" aria-hidden>
                {tab.icon}
              </span>
              {t(tab.labelKey)}

              {tab.href === '/cart' && mounted && count > 0 && (
                <span
                  className={cn(
                    'absolute right-2 top-1 min-w-[18px] rounded-full px-1 text-[10px] font-bold leading-[18px]',
                    active ? 'bg-white text-brand-600' : 'bg-brand-500 text-white',
                  )}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
