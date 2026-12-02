'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { hapticImpact } from '@/lib/telegram';

type Variant = 'primary' | 'glass' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-gradient-to-br from-flame-500 via-brand-500 to-brand-600 text-white shadow-lift hover:shadow-lift disabled:from-ink-300 disabled:via-ink-300 disabled:to-ink-300 disabled:shadow-none',
  glass: 'glass text-[color:var(--app-text)] hover:bg-white/80 dark:hover:bg-white/10',
  ghost: 'bg-transparent text-[color:var(--app-text)] hover:bg-black/5 dark:hover:bg-white/10',
  danger: 'bg-red-500/90 text-white hover:bg-red-500',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-2xl',
  md: 'h-11 px-5 text-[15px] rounded-3xl',
  lg: 'h-14 px-6 text-base rounded-3xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  onClick,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={(event) => {
        if (!disabled && !loading) hapticImpact('light');
        onClick?.(event);
      }}
      className={cn(
        'press inline-flex items-center justify-center gap-2 font-semibold tracking-tight',
        'disabled:cursor-not-allowed disabled:opacity-70',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      ) : (
        leftIcon
      )}
      <span className="truncate">{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
