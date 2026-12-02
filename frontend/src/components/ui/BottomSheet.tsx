'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useLockBodyScroll } from '@/hooks';
import { cn } from '@/lib/cn';
import { hapticImpact, showBackButton } from '@/lib/telegram';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Pastga yopishgan panel (sticky footer) */
  footer?: React.ReactNode;
  maxHeight?: string;
}

/**
 * Pastdan ochiladigan oyna: pastga surib yopish (swipe-to-dismiss),
 * Telegram BackButton va Escape bilan yopilish, scroll bloki.
 */
export function BottomSheet({ open, onClose, title, children, footer, maxHeight = '92vh' }: BottomSheetProps) {
  const [dragY, setDragY] = useState(0);
  const [closing, setClosing] = useState(false);
  const startY = useRef<number | null>(null);

  useLockBodyScroll(open);

  const close = useCallback(() => {
    setClosing(true);
    hapticImpact('soft');
    setTimeout(() => {
      setClosing(false);
      setDragY(0);
      onClose();
    }, 180);
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };

    window.addEventListener('keydown', onKeyDown);
    const detachBackButton = showBackButton(close);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      detachBackButton();
    };
  }, [open, close]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Yopish"
        onClick={close}
        className={cn(
          'absolute inset-0 bg-ink-900/45 backdrop-blur-sm transition-opacity duration-200',
          closing ? 'opacity-0' : 'animate-fade-in opacity-100',
        )}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          transform: `translateY(${closing ? 100 : 0}%) translateY(${dragY}px)`,
          maxHeight,
          transition: startY.current === null ? 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
        }}
        className={cn(
          'glass-strong relative flex w-full max-w-lg flex-col overflow-hidden',
          'rounded-t-5xl border-b-0 shadow-sheet',
          !closing && 'animate-sheet-up',
        )}
      >
        {/* Tortish uchun joy */}
        <div
          className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-3"
          onTouchStart={(event) => {
            startY.current = event.touches[0].clientY;
          }}
          onTouchMove={(event) => {
            if (startY.current === null) return;
            const delta = event.touches[0].clientY - startY.current;
            if (delta > 0) setDragY(delta);
          }}
          onTouchEnd={() => {
            const shouldClose = dragY > 110;
            startY.current = null;
            if (shouldClose) close();
            else setDragY(0);
          }}
        >
          <span className="h-1.5 w-11 rounded-full bg-ink-300/60" />
        </div>

        {title && (
          <div className="shrink-0 px-5 pb-2">
            <h3 className="text-lg font-bold tracking-tight">{title}</h3>
          </div>
        )}

        <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>

        {footer && (
          <div className="glass-strong safe-bottom sticky bottom-0 shrink-0 border-t border-white/40 px-5 pt-3 dark:border-white/10">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
