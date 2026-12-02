'use client';

import { useRouter, usePathname } from 'next/navigation';

import { useMounted } from '@/hooks';

import { hapticImpact } from '@/lib/telegram';
import { selectGoodsTotal, selectItemsCount, useCartStore } from '@/store/cartStore';
import { useT } from '@/store/langStore';

/**
 * Mobil ekranga moslashgan sticky savatcha paneli.
 * Savatcha bo'sh bo'lsa yoki savat sahifasida bo'lsak — ko'rinmaydi.
 */
export function StickyCartBar() {
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useMounted();

  const count = useCartStore(selectItemsCount);
  const total = useCartStore(selectGoodsTotal);
  const { t, money } = useT();

  if (!mounted || count === 0 || pathname === '/cart') return null;

  return (
    <div className="fixed inset-x-0 bottom-[76px] z-40 px-4">
      <button
        type="button"
        onClick={() => {
          hapticImpact('medium');
          router.push('/cart');
        }}
        className="press animate-fade-up mx-auto flex w-full max-w-lg items-center gap-3 rounded-4xl bg-gradient-to-r from-flame-500 via-brand-500 to-brand-600 px-4 py-3 text-white shadow-lift"
      >
        <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 text-lg">
          🛒
          <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-white px-1 text-[10px] font-bold leading-[18px] text-brand-600">
            {count}
          </span>
        </span>

        <span className="flex-1 text-left">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-white/80">{t('cart.title')}</span>
          <span className="block text-[15px] font-extrabold">{money(total)}</span>
        </span>

        <span className="rounded-2xl bg-white/20 px-3 py-2 text-[13px] font-bold">{t('cart.checkout')} →</span>
      </button>
    </div>
  );
}
