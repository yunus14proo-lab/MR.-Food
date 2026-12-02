'use client';

import { useEffect, useRef, useState } from 'react';

import { getInitData, getTelegramUser, type TelegramUser } from '@/lib/telegram';

/** SSR va klient HTML'i mos bo'lishi uchun: localStorage'ga bog'liq UI shundan keyin render qilinadi. */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function useDebounced<T>(value: T, delay = 220): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function useTelegramUser(): { user: TelegramUser | null; initData: string } {
  const [state, setState] = useState<{ user: TelegramUser | null; initData: string }>({ user: null, initData: '' });

  useEffect(() => {
    setState({ user: getTelegramUser(), initData: getInitData() });
  }, []);

  return state;
}

/** Element ko'rinishga kirganda animatsiyani ishga tushirish uchun. */
export function useInView<T extends HTMLElement>(options?: IntersectionObserverInit) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, options ?? { rootMargin: '80px' });

    observer.observe(element);
    return () => observer.disconnect();
  }, [options]);

  return { ref, inView };
}

/** Sahifa scroll'ini bloklash (bottom sheet / onboarding ochilganda). */
export function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}
