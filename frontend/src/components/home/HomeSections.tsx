'use client';

import { useRouter } from 'next/navigation';

import { ProductCard } from '@/components/catalog/ProductCard';
import { GlassCard, SectionTitle, Skeleton } from '@/components/ui/GlassCard';
import { useTelegramUser } from '@/hooks';
import { cn } from '@/lib/cn';
import { deliveryConfig } from '@/lib/delivery';
import { hapticSelection } from '@/lib/telegram';
import { useT } from '@/store/langStore';
import { popularProducts, useMenuStore } from '@/store/menuStore';
import { useUiStore } from '@/store/uiStore';

export function HeroWelcome() {
  const { user } = useTelegramUser();
  const { t } = useT();
  const menu = useMenuStore((state) => state.menu);
  const router = useRouter();

  return (
    <GlassCard className="relative overflow-hidden" padded={false}>
      <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-flame-500/25 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-6 h-32 w-32 rounded-full bg-amber-400/25 blur-2xl" />

      <div className="relative p-5">
        <p className="mb-1 text-[12px] font-bold uppercase tracking-wider text-brand-500">
          {user?.first_name ? `${t('top.greeting')}, ${user.first_name}! 👋` : `${t('home.welcome')} 👋`}
        </p>
        <h1 className="mb-1.5 text-[25px] font-black leading-tight tracking-tight">
          {t('home.heroTitle')} 🍕
        </h1>
        <p className="mb-4 max-w-[17rem] text-[13.5px] leading-relaxed text-muted">
          {t('home.heroText')}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              hapticSelection();
              router.push('/catalog');
            }}
            className="press rounded-3xl bg-gradient-to-br from-flame-500 to-brand-600 px-5 py-2.5 text-[14px] font-bold text-white shadow-lift"
          >
            {t('home.openMenu')}
          </button>
          <span className="glass rounded-3xl px-3.5 py-2 text-[12px] font-bold">
            🕒 {menu?.brand.workHours ?? '09:00 - 23:00'}
          </span>
        </div>
      </div>

      <div className="pointer-events-none absolute -bottom-3 right-2 animate-float text-[64px] opacity-90" aria-hidden>
        🍔
      </div>
    </GlassCard>
  );
}

/** Yetkazib berish shartlari: narx va bepul bo'lish chegarasi. */
export function FreeDeliveryBanner() {
  const menu = useMenuStore((state) => state.menu);
  const { t, money, lang } = useT();

  const config = deliveryConfig(menu);
  const notes = menu?.delivery?.notes?.[lang];

  const title = notes?.free ?? t('cart.freeDeliveryReached');
  const subtitle = notes?.fee ?? `${t('cart.delivery')}: ${money(config.fee)}`;

  return (
    <div className="relative overflow-hidden rounded-4xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-400 p-[1.5px] shadow-lift">
      <div className="flex items-center gap-3 rounded-4xl bg-[color:var(--app-bg)]/90 px-4 py-3 backdrop-blur-md">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-amber-400 text-xl shadow-lift">
          🛵
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-extrabold leading-tight">{title}</p>
          <p className="text-[11.5px] text-muted">{subtitle}</p>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-300">
          {money(config.freeFrom, false)}+
        </span>
      </div>
    </div>
  );
}

export function CategoryGrid() {
  const router = useRouter();
  const menu = useMenuStore((state) => state.menu);
  const loading = useMenuStore((state) => state.loading);
  const setActiveCategory = useUiStore((state) => state.setActiveCategory);
  const { text, lang } = useT();

  if (loading && !menu) {
    return (
      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-[92px]" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2.5">
      {(menu?.categories ?? []).map((category, index) => (
        <button
          key={category.id}
          type="button"
          onClick={() => {
            hapticSelection();
            setActiveCategory(String(category.id));
            router.push('/catalog');
          }}
          className={cn(
            'glass press flex flex-col items-center gap-1 rounded-4xl px-2 py-3.5',
            'animate-fade-up',
          )}
          style={{ animationDelay: `${index * 40}ms` }}
        >
          <span className="text-[26px] leading-none" aria-hidden>
            {category.emoji}
          </span>
          <span className="line-clamp-2 text-center text-[11.5px] font-bold leading-tight">{text(category.name, category.i18n)}</span>
          <span className="text-[10px] text-muted">
            {category.itemsCount}
            {lang === 'uz' ? ' ta' : ''}
          </span>
        </button>
      ))}
    </div>
  );
}

export function PopularRail() {
  const menu = useMenuStore((state) => state.menu);
  const loading = useMenuStore((state) => state.loading);
  const router = useRouter();
  const products = popularProducts(menu);
  const { t } = useT();

  return (
    <section>
      <SectionTitle
        title={t('home.popular')}
        subtitle={t('home.popularSub')}
        action={
          <button
            type="button"
            onClick={() => router.push('/catalog')}
            className="press text-[12.5px] font-bold text-brand-500"
          >
            {t('home.seeAll')} →
          </button>
        }
      />

      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
        {loading && !menu
          ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[206px] w-[158px] shrink-0" />)
          : products.map((product) => <ProductCard key={product.id} product={product} layout="rail" />)}
      </div>
    </section>
  );
}
