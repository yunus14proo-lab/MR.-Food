'use client';

import { SafeImage } from '@/components/ui/SafeImage';
import { Stepper } from '@/components/ui/Stepper';
import { cn } from '@/lib/cn';
import { useT } from '@/store/langStore';
import { hapticImpact } from '@/lib/telegram';
import { useCartStore } from '@/store/cartStore';
import { useMenuStore } from '@/store/menuStore';
import { useUiStore } from '@/store/uiStore';

/**
 * Order Bump — buyurtmani tasdiqlashdan oldingi qo'shimcha taklif.
 * Switch bosilganda savatchaga chegirmali narxda qo'shiladi
 * (narx backend'dagi `orderBump.offers[].bumpPrice` bilan tekshiriladi).
 */
export function OrderBumpCard() {
  const menu = useMenuStore((state) => state.menu);
  const bump = useCartStore((state) => state.bump);
  const setBump = useCartStore((state) => state.setBump);
  const setBumpQuantity = useCartStore((state) => state.setBumpQuantity);
  const { t, money, lang } = useT();
  const showToast = useUiStore((state) => state.showToast);

  const orderBump = menu?.orderBump;
  if (!orderBump?.enabled || orderBump.offers.length === 0) return null;

  return (
    <section>
      <div className="mb-2 px-1">
        <h2 className="text-[16px] font-bold tracking-tight">🎁 {lang === 'uz' ? orderBump.title : (orderBump.i18n?.[lang]?.title ?? orderBump.title)}</h2>
        <p className="text-[12px] text-muted">{lang === 'uz' ? orderBump.subtitle : (orderBump.i18n?.[lang]?.subtitle ?? orderBump.subtitle)}</p>
      </div>

      <div className="space-y-2.5">
        {orderBump.offers.map((offer) => {
          const active = bump?.offerId === offer.id;

          return (
            <div
              key={offer.id}
              className={cn(
                'relative overflow-hidden rounded-4xl p-[1.5px] transition-all',
                active ? 'bg-gradient-to-r from-flame-500 to-brand-600 shadow-lift' : 'bg-transparent',
              )}
            >
              <div className={cn('glass flex items-center gap-3 rounded-4xl p-3', active && 'bg-white/85 dark:bg-white/10')}>
                <SafeImage
                  product={{ id: offer.productId, categoryId: 'snaklar', image: offer.image, name: offer.productName }}
                  className="h-14 w-14 shrink-0"
                  rounded="rounded-2xl"
                  emojiClassName="text-xl"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-[13.5px] font-bold leading-tight">{lang === 'uz' ? offer.label : (offer.i18n?.[lang]?.label ?? offer.label)}</h3>
                    {offer.badge && (
                      <span className="shrink-0 rounded-full bg-brand-500 px-1.5 py-0.5 text-[9.5px] font-black text-white">
                        {offer.badge}
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-1 text-[11px] text-muted">{lang === 'uz' ? offer.description : (offer.i18n?.[lang]?.description ?? offer.description)}</p>
                  <p className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-[14px] font-extrabold">{money(offer.bumpPrice)}</span>
                    {offer.originalPrice > offer.bumpPrice && (
                      <span className="text-[11px] font-semibold text-muted line-through">
                        {money(offer.originalPrice, false)}
                      </span>
                    )}
                  </p>
                </div>

                {/* Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  aria-label={lang === 'uz' ? offer.label : (offer.i18n?.[lang]?.label ?? offer.label)}
                  onClick={() => {
                    hapticImpact('medium');
                    if (active) {
                      setBump(null);
                      showToast('Qo‘shimcha taklif olib tashlandi', 'info');
                    } else {
                      setBump(offer, 1);
                      showToast(`${offer.productName} chegirmali narxda qo‘shildi`);
                    }
                  }}
                  className={cn(
                    'press relative h-7 w-12 shrink-0 rounded-full transition-colors',
                    active ? 'bg-gradient-to-r from-flame-500 to-brand-600' : 'bg-ink-300/40',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all',
                      active ? 'left-6' : 'left-1',
                    )}
                  />
                </button>
              </div>

              {active && (
                <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-1">
                  <span className="text-[11.5px] font-semibold text-muted">{t('bump.add')}</span>
                  <Stepper
                    size="sm"
                    value={bump?.quantity ?? 1}
                    min={1}
                    max={offer.maxQuantity || 1}
                    onChange={setBumpQuantity}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
