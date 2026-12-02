'use client';

import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';

interface PriceTagProps {
  /** Tanlangan o'lcham narxi yoki oddiy narx */
  price: number;
  /** Pizzalar uchun: o'lcham tanlanmagan bo'lsa "50 000 so'mdan" ko'rinishi */
  from?: boolean;
  oldPrice?: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: 'text-[13px]',
  md: 'text-[15px]',
  lg: 'text-xl',
};

export function PriceTag({ price, from = false, oldPrice, className, size = 'md' }: PriceTagProps) {
  return (
    <span className={cn('inline-flex items-baseline gap-1.5 font-extrabold tracking-tight', SIZES[size], className)}>
      {oldPrice && oldPrice > price && (
        <span className="text-[12px] font-semibold text-muted line-through">{formatPrice(oldPrice, false)}</span>
      )}
      <span>{formatPrice(price)}</span>
      {from && <span className="text-[11px] font-semibold text-muted">dan</span>}
    </span>
  );
}
