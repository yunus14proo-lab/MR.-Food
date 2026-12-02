'use client';

import { useRouter } from 'next/navigation';

import { ProductCard } from '@/components/catalog/ProductCard';
import { GlassCard, SectionTitle, Skeleton } from '@/components/ui/GlassCard';
import { useTelegramUser } from '@/hooks';
import { cn } from '@/lib/cn';
import { hapticSelection } from '@/lib/telegram';
import { popularProducts, useMenuStore } from '@/store/menuStore';
import { useUiStore } from '@/store/uiStore';

export function HeroWelcome() {
  const { user } = useTelegramUser();
  const menu = useMenuStore((state) => state.menu);
  const router = useRouter();

  return (
    <GlassCard className="relative overflow-hidden" padded={false}>
      <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-flame-500/25 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-6 h-32 w-32 rounded-full bg-amber-400/25 blur-2xl" />

      <div className="relative p-5">
        <p className="mb-1 text-[12px] font-bold uppercase tracking-wider text-brand-500">
          {user?.first_name ? `Salom, ${user.first_name}! 👋` : 'Xush kelibsiz! 👋'}
        </p>
        <h1 className="mb-1.5 text-[25px] font-black leading-tight tracking-tight">
          Issiq pizzalar,
          <br />
          sersuv burgerlar 🍕
        </h1>
        <p className="mb-4 max-w-[17rem] text-[13.5px] leading-relaxed text-muted">
          {menu?.brand.tagline ?? 'Mazali lavashlar va tezkor yetkazib berish'} — bir necha bosishda buyurtma qiling.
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
            Menyuni ochish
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

export function FreeDeliveryBanner() {
  const menu = useMenuStore((state) => state.menu);
  const note = menu?.delivery.freeDeliveryNote ?? "Bo'ston ichida bepul yetkazib berish";

  return (
    <div className="relative overflow-hidden rounded-4xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-400 p-[1.5px] shadow-lift">
      <div className="flex items-center gap-3 rounded-4xl bg-[color:var(--app-bg)]/90 px-4 py-3 backdrop-blur-md">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-amber-400 text-xl shadow-lift">
          🛵
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-extrabold leading-tight">{note}</p>
          <p className="text-[11.5px] text-muted">Yetkazish narxi: 0 so‘m · Minimal summa yo‘q</p>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-black text-emerald-600 dark:text-emerald-300">
          BEPUL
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
          <span className="line-clamp-2 text-center text-[11.5px] font-bold leading-tight">{category.name}</span>
          <span className="text-[10px] text-muted">{category.itemsCount} ta</span>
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

  return (
    <section>
      <SectionTitle
        title="Ommabop taomlar"
        subtitle="Eng ko‘p buyurtma qilinadiganlar"
        action={
          <button
            type="button"
            onClick={() => router.push('/catalog')}
            className="press text-[12.5px] font-bold text-brand-500"
          >
            Barchasi →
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
