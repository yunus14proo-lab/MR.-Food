'use client';

import { useEffect, useMemo, useState } from 'react';

import { cn } from '@/lib/cn';
import { imageCandidates } from '@/services/api';

const CATEGORY_FALLBACK: Record<string, { emoji: string; from: string; to: string }> = {
  pizzalar: { emoji: '🍕', from: 'from-amber-400/70', to: 'to-brand-500/70' },
  burgerlar: { emoji: '🍔', from: 'from-flame-400/70', to: 'to-brand-600/70' },
  lavash: { emoji: '🌯', from: 'from-amber-400/60', to: 'to-flame-500/70' },
  'xaggi-nonburger': { emoji: '🥙', from: 'from-amber-300/70', to: 'to-flame-400/70' },
  'hot-dog': { emoji: '🌭', from: 'from-brand-300/70', to: 'to-flame-500/70' },
  snaklar: { emoji: '🍟', from: 'from-amber-300/80', to: 'to-amber-600/70' },
};

interface SafeImageProps {
  product: { id: string; categoryId: string | number; image?: string; name?: string };
  alt?: string;
  className?: string;
  /** fallback emoji o'lchami */
  emojiClassName?: string;
  rounded?: string;
  priority?: boolean;
}

/**
 * Rasm hali yuklanmagan holat uchun chiroyli fallback.
 *
 * Bir nechta manzilni ketma-ket sinaydi:
 *   /images/mr-food/<slug>.jpg -> .png -> .webp
 *   /images/mr-food/<kategoriya>/<slug>.jpg -> backend static
 * Hammasi topilmasa — kategoriya emojisi + iliq gradient ko'rsatiladi.
 * public/images/mr-food/ ga rasm qo'yilgach avtomatik chiqadi.
 */
export function SafeImage({
  product,
  alt,
  className,
  emojiClassName = 'text-5xl',
  rounded = 'rounded-3xl',
  priority = false,
}: SafeImageProps) {
  const candidates = useMemo(() => imageCandidates(product), [product]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setIndex(0);
    setLoaded(false);
  }, [product.id]);

  const fallback = CATEGORY_FALLBACK[String(product.categoryId)] ?? {
    emoji: '🍽️',
    from: 'from-amber-300/70',
    to: 'to-brand-400/70',
  };

  const exhausted = index >= candidates.length;

  return (
    <div className={cn('relative overflow-hidden', rounded, className)}>
      {/* Fallback qatlami — rasm kelmaguncha ko'rinadi */}
      <div
        className={cn(
          'absolute inset-0 flex items-center justify-center bg-gradient-to-br',
          fallback.from,
          fallback.to,
          'transition-opacity duration-500',
          loaded ? 'opacity-0' : 'opacity-100',
        )}
      >
        <span className={cn('drop-shadow-sm', emojiClassName)} aria-hidden>
          {fallback.emoji}
        </span>
        {/* yumshoq yorqinlik */}
        <span className="pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-white/30 blur-2xl" />
      </div>

      {!exhausted && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={candidates[index]}
          src={candidates[index]}
          alt={alt ?? product.name ?? ''}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setIndex((current) => current + 1)}
          className={cn(
            'relative h-full w-full object-cover transition-all duration-500',
            loaded ? 'scale-100 opacity-100' : 'scale-105 opacity-0',
          )}
        />
      )}
    </div>
  );
}
