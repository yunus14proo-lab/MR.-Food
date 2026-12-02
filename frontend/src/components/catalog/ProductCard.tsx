'use client';

import { PriceTag } from '@/components/ui/PriceTag';
import { SafeImage } from '@/components/ui/SafeImage';
import { useMounted } from '@/hooks';
import { cn } from '@/lib/cn';
import { hapticImpact } from '@/lib/telegram';
import { selectLineQuantity, useCartStore } from '@/store/cartStore';
import { useUiStore } from '@/store/uiStore';
import { useT } from '@/store/langStore';
import type { Product } from '@/types';

interface ProductCardProps {
  product: Product;
  layout?: 'grid' | 'rail';
}

export function ProductCard({ product, layout = 'grid' }: ProductCardProps) {
  const openProduct = useUiStore((state) => state.openProduct);
  const addLine = useCartStore((state) => state.addLine);
  const showToast = useUiStore((state) => state.showToast);
  const mounted = useMounted();
  const inCart = useCartStore((state) => selectLineQuantity(state, product.id));
  const { text, t } = useT();

  const open = () => {
    hapticImpact('light');
    openProduct(product);
  };

  /** O'lchamsiz mahsulotni bitta bosishda savatga qo'shish; pizzalar uchun sheet ochiladi. */
  const quickAdd = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (product.hasSizes) {
      open();
      return;
    }
    addLine({ product, quantity: 1 });
    hapticImpact('medium');
    showToast(`${text(product.name, product.i18n)} +1`);
  };

  return (
    <article
      onClick={open}
      className={cn(
        'glass press group relative cursor-pointer overflow-hidden rounded-4xl',
        layout === 'rail' ? 'w-[158px] shrink-0' : 'w-full',
      )}
    >
      <div className="relative">
        <SafeImage
          product={product}
          className={cn('w-full', layout === 'rail' ? 'h-[108px]' : 'h-[126px]')}
          rounded="rounded-t-4xl"
          emojiClassName="text-4xl"
        />

        {product.hasSizes && (
          <span className="absolute left-2 top-2 rounded-full bg-ink-900/55 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
            {t('product.sizesBadge', { count: product.variants.length })}
          </span>
        )}

        {mounted && inCart > 0 && (
          <span className="absolute right-2 top-2 min-w-[20px] rounded-full bg-brand-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white shadow-lift">
            {inCart}
          </span>
        )}
      </div>

      <div className="p-3">
        <h3 className="mb-0.5 line-clamp-2 min-h-[34px] text-[13.5px] font-bold leading-tight tracking-tight">
          {text(product.name, product.i18n)}
        </h3>

        {layout === 'grid' && product.description && (
          <p className="mb-1.5 line-clamp-1 text-[11px] text-muted">{text(product.description, product.i18n, 'description')}</p>
        )}

        <div className="mt-1 flex items-center justify-between gap-2">
          <PriceTag price={product.hasSizes ? product.minPrice : (product.price ?? 0)} from={product.hasSizes} size="sm" />

          <button
            type="button"
            aria-label="Savatchaga qo'shish"
            onClick={quickAdd}
            className="press flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-flame-500 to-brand-600 text-lg font-bold text-white shadow-lift"
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}
