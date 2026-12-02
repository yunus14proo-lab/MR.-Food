'use client';

import { useEffect } from 'react';

import { cn } from '@/lib/cn';
import { useUiStore } from '@/store/uiStore';

const ICONS: Record<string, string> = {
  success: '✅',
  info: 'ℹ️',
  error: '⚠️',
};

export function ToastHost() {
  const toast = useUiStore((state) => state.toast);
  const hideToast = useUiStore((state) => state.hideToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, 2400);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[84px] z-[60] flex justify-center px-4">
      <div
        key={toast.id}
        className={cn(
          'glass-strong animate-fade-up flex items-center gap-2 rounded-3xl px-4 py-2.5 shadow-glass',
          toast.kind === 'error' && 'border-red-300/60',
        )}
      >
        <span aria-hidden>{ICONS[toast.kind] ?? '✅'}</span>
        <span className="text-sm font-semibold">{toast.text}</span>
      </div>
    </div>
  );
}
