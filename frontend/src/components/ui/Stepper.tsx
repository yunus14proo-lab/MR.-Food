'use client';

import { cn } from '@/lib/cn';
import { useT } from '@/store/langStore';
import { hapticSelection } from '@/lib/telegram';

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  className?: string;
}

/** Miqdor tanlash (− 2 +). */
export function Stepper({ value, onChange, min = 1, max = 30, size = 'md', className }: StepperProps) {
  const { t } = useT();
  const button =
    size === 'sm'
      ? 'h-8 w-8 text-lg'
      : 'h-10 w-10 text-xl';

  const change = (next: number) => {
    if (next < min || next > max) return;
    hapticSelection();
    onChange(next);
  };

  return (
    <div
      className={cn(
        'glass inline-flex items-center gap-1 rounded-full p-1',
        className,
      )}
    >
      <button
        type="button"
        aria-label={t('a11y.decrease')}
        onClick={() => change(value - 1)}
        disabled={value <= min}
        className={cn(
          'press flex items-center justify-center rounded-full font-bold',
          'bg-white/70 text-ink-700 disabled:opacity-40 dark:bg-white/10 dark:text-ink-50',
          button,
        )}
      >
        −
      </button>

      <span className={cn('min-w-7 text-center font-bold tabular-nums', size === 'sm' ? 'text-sm' : 'text-base')}>
        {value}
      </span>

      <button
        type="button"
        aria-label={t('a11y.increase')}
        onClick={() => change(value + 1)}
        disabled={value >= max}
        className={cn(
          'press flex items-center justify-center rounded-full font-bold',
          'bg-gradient-to-br from-flame-500 to-brand-600 text-white disabled:opacity-40',
          button,
        )}
      >
        +
      </button>
    </div>
  );
}
