'use client';

import { useEffect, useMemo, useState } from 'react';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { Stepper } from '@/components/ui/Stepper';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import { hapticImpact, hapticSelection } from '@/lib/telegram';
import { useCartStore } from '@/store/cartStore';
import { useT } from '@/store/langStore';
import { useUiStore } from '@/store/uiStore';
import type { ProductVariant } from '@/types';

/**
 * Qo'shimcha tanlovlar — NARXGA TA'SIR QILMAYDI.
 * Ular oshxonaga izoh sifatida yuboriladi, shuning uchun backend'dagi
 * server tomonidagi narx tekshiruvi bilan mos keladi.
 */
const OPTIONS_BY_CATEGORY: Record<string, string[]> = {
  pizzalar: ['Achchiq sous', 'Ketchup', 'Mayonez', 'Rayhonsiz', 'Kesib bering'],
  burgerlar: ['Achchiq sous', 'Ketchup', 'Mayonez', 'Piyozsiz', 'Pomidorsiz'],
  lavash: ['Achchiq sous', 'Mayonez', 'Piyozsiz', 'Achchiqsiz', 'Kartoshkasiz'],
  'xaggi-nonburger': ['Achchiq sous', 'Ketchup', 'Piyozsiz', 'Achchiqsiz'],
  'hot-dog': ['Ketchup', 'Mayonez', 'Xantal', 'Piyozsiz'],
  snaklar: ['Ketchup', 'Tuzsiz', 'Cheese sous'],
};

export function ProductSheet() {
  const { t, money, text, lang } = useT();
  const product = useUiStore((state) => state.sheetProduct);
  const closeProduct = useUiStore((state) => state.closeProduct);
  const showToast = useUiStore((state) => state.showToast);
  const addLine = useCartStore((state) => state.addLine);

  const [variant, setVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [options, setOptions] = useState<string[]>([]);
  const [note, setNote] = useState('');

  // Mahsulot o'zgarganda holatni tiklash: pizzalar uchun 2-o'lcham (O'rta) sukut bo'yicha
  useEffect(() => {
    if (!product) return;
    setVariant(product.hasSizes ? (product.variants[1] ?? product.variants[0] ?? null) : null);
    setQuantity(1);
    setOptions([]);
    setNote('');
  }, [product]);

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    if (product.hasSizes) return variant?.price ?? product.minPrice;
    return product.price ?? product.minPrice;
  }, [product, variant]);

  const total = unitPrice * quantity;
  const availableOptions = product ? (OPTIONS_BY_CATEGORY[String(product.categoryId)] ?? []) : [];

  const toggleOption = (option: string) => {
    hapticSelection();
    setOptions((current) =>
      current.includes(option) ? current.filter((item) => item !== option) : [...current, option],
    );
  };

  const submit = () => {
    if (!product) return;
    addLine({ product, variant, quantity, options, note: note.trim() });
    hapticImpact('medium');
    showToast(`${text(product.name, product.i18n)} +1`);
    closeProduct();
  };

  return (
    <BottomSheet
      open={Boolean(product)}
      onClose={closeProduct}
      footer={
        <Button size="lg" fullWidth onClick={submit} className="mb-1">
          <span className="flex w-full items-center justify-between gap-3">
            <span>{t('product.addToCart')}</span>
            <span className="rounded-2xl bg-white/20 px-2.5 py-1 text-[13px] font-extrabold">
              {money(total)}
            </span>
          </span>
        </Button>
      }
    >
      {product && (
        <div className="pb-2">
          <SafeImage
            product={product}
            className="mb-4 h-48 w-full"
            rounded="rounded-4xl"
            emojiClassName="text-7xl"
            priority
          />

          <div className="mb-1 flex items-start justify-between gap-3">
            <h2 className="text-[21px] font-black leading-tight tracking-tight">{text(product.name, product.i18n)}</h2>
            <span className="glass shrink-0 rounded-2xl px-2.5 py-1 text-[11px] font-bold">
              {product.categoryName}
            </span>
          </div>

          {product.description && (
            <p className="mb-4 text-[14px] leading-relaxed text-muted">{text(product.description, product.i18n, 'description')}</p>
          )}

          {/* Pizzalar uchun 4 ta o'lcham — narx darhol o'zgaradi */}
          {product.hasSizes && (
            <section className="mb-5">
              <p className="mb-2 text-[13px] font-bold">{t('product.size')}</p>
              <div className="grid grid-cols-4 gap-2">
                {product.variants.map((item) => {
                  const active = variant?.sizeId === item.sizeId;
                  return (
                    <button
                      key={item.sizeId}
                      type="button"
                      onClick={() => {
                        hapticSelection();
                        setVariant(item);
                      }}
                      className={cn(
                        'press flex flex-col items-center gap-0.5 rounded-3xl px-1 py-2.5 transition-all',
                        active
                          ? 'bg-gradient-to-br from-flame-500 to-brand-600 text-white shadow-lift'
                          : 'glass text-[color:var(--app-text)]',
                      )}
                    >
                      <span className="text-[12.5px] font-extrabold leading-none">{lang === 'uz' ? item.sizeLabel : (item.sizeLabelI18n?.[lang] ?? item.sizeLabel)}</span>
                      {item.diameter && (
                        <span className={cn('text-[10px] font-semibold', active ? 'text-white/85' : 'text-muted')}>
                          {item.diameter}
                        </span>
                      )}
                      <span className="text-[11px] font-bold tabular-nums">{money(item.price, false)}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Qo'shimchalar (narxga ta'sir qilmaydi) */}
          {availableOptions.length > 0 && (
            <section className="mb-5">
              <p className="mb-1 text-[13px] font-bold">{t('product.extras')}</p>
              <p className="mb-2 text-[11px] text-muted">Narxga ta’sir qilmaydi — oshxonaga izoh sifatida yuboriladi</p>
              <div className="flex flex-wrap gap-2">
                {availableOptions.map((option) => {
                  const active = options.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleOption(option)}
                      className={cn(
                        'press rounded-3xl px-3 py-1.5 text-[12.5px] font-semibold transition-all',
                        active ? 'bg-brand-500 text-white shadow-lift' : 'glass text-[color:var(--app-text)]',
                      )}
                    >
                      {active ? '✓ ' : '+ '}
                      {option}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Izoh */}
          <section className="mb-5">
            <p className="mb-2 text-[13px] font-bold">{t('product.note')}</p>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 200))}
              rows={2}
              placeholder={t('product.notePlaceholder')}
              className="glass w-full resize-none rounded-3xl px-4 py-3 text-[14px] outline-none placeholder:text-ink-300"
            />
          </section>

          {/* Miqdor */}
          <section className="mb-2 flex items-center justify-between">
            <div>
              <p className="text-[13px] font-bold">Miqdor</p>
              <p className="text-[11px] text-muted">
                {money(unitPrice)}
              </p>
            </div>
            <Stepper value={quantity} onChange={setQuantity} max={20} />
          </section>
        </div>
      )}
    </BottomSheet>
  );
}
