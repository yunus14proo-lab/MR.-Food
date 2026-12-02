'use client';

import { SafeImage } from '@/components/ui/SafeImage';
import { Stepper } from '@/components/ui/Stepper';
import { formatPrice } from '@/lib/format';
import { hapticImpact } from '@/lib/telegram';
import { useCartStore } from '@/store/cartStore';
import { useUiStore } from '@/store/uiStore';
import type { CartLine } from '@/types';

export function CartItemRow({ line }: { line: CartLine }) {
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeLine = useCartStore((state) => state.removeLine);
  const showToast = useUiStore((state) => state.showToast);

  return (
    <div className="glass flex gap-3 rounded-4xl p-3">
      <SafeImage
        product={{ id: line.productId, categoryId: line.categoryId, image: line.image, name: line.name }}
        className="h-[72px] w-[72px] shrink-0"
        rounded="rounded-3xl"
        emojiClassName="text-2xl"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-[14px] font-bold leading-tight">{line.name}</h3>
            {line.sizeLabel && (
              <span className="mt-0.5 inline-block rounded-full bg-brand-500/15 px-2 py-0.5 text-[10.5px] font-bold text-brand-600 dark:text-brand-300">
                {line.sizeLabel}
              </span>
            )}
          </div>

          <button
            type="button"
            aria-label="O'chirish"
            onClick={() => {
              hapticImpact('soft');
              removeLine(line.lineId);
              showToast(`${line.name} savatchadan olib tashlandi`, 'info');
            }}
            className="press flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/5 text-[13px] text-muted dark:bg-white/10"
          >
            ✕
          </button>
        </div>

        {(line.options.length > 0 || line.note) && (
          <p className="mt-1 line-clamp-2 text-[11px] text-muted">
            {[line.options.join(', '), line.note].filter(Boolean).join(' · ')}
          </p>
        )}

        <div className="mt-2 flex items-end justify-between gap-2">
          <div>
            <p className="text-[15px] font-extrabold leading-none">{formatPrice(line.unitPrice * line.quantity)}</p>
            {line.quantity > 1 && (
              <p className="mt-0.5 text-[10.5px] text-muted">{line.quantity} × {formatPrice(line.unitPrice)}</p>
            )}
          </div>

          <Stepper
            size="sm"
            value={line.quantity}
            min={1}
            onChange={(value) => setQuantity(line.lineId, value)}
          />
        </div>
      </div>
    </div>
  );
}
