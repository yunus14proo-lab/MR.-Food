'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { useLockBodyScroll } from '@/hooks';
import { cn } from '@/lib/cn';
import { hapticImpact, hapticSelection, showBackButton } from '@/lib/telegram';
import { useUiStore } from '@/store/uiStore';

interface Story {
  id: string;
  label: string;
  emoji: string;
  ring: string;
  gradient: string;
  title: string;
  text: string;
  cta?: { label: string; categoryId: string };
}

export const STORIES: Story[] = [
  {
    id: 'free-delivery',
    label: 'Bepul',
    emoji: '🛵',
    ring: 'from-emerald-400 to-amber-400',
    gradient: 'from-emerald-500 via-emerald-400 to-amber-400',
    title: "Bo‘ston ichida bepul yetkazish",
    text: 'Buyurtma summasidan qat’i nazar — Bo‘ston hududiga yetkazib berish 0 so‘m. Qo‘shimcha to‘lov yo‘q.',
    cta: { label: 'Menyuni ko‘rish', categoryId: 'all' },
  },
  {
    id: 'pizza-hit',
    label: 'Pizza hit',
    emoji: '🍕',
    ring: 'from-flame-500 to-brand-600',
    gradient: 'from-flame-500 via-brand-500 to-brand-700',
    title: 'Pizza assarti — eng mashhur',
    text: 'Barcha to‘ldirmalardan biroz: 4 xil o‘lchamda, 55 000 so‘mdan boshlab. Family o‘lcham — katta davra uchun.',
    cta: { label: 'Pizzalarni ko‘rish', categoryId: 'pizzalar' },
  },
  {
    id: 'burger',
    label: 'Burger',
    emoji: '🍔',
    ring: 'from-amber-400 to-flame-500',
    gradient: 'from-amber-400 via-flame-500 to-brand-600',
    title: 'Bigburger cheeze',
    text: 'Ikki qatlam sersuv kotlet, ikki bo‘lak cheddar va maxsus sous — 48 000 so‘m.',
    cta: { label: 'Burgerlarni ko‘rish', categoryId: 'burgerlar' },
  },
  {
    id: 'lavash',
    label: 'Lavash',
    emoji: '🌯',
    ring: 'from-brand-400 to-amber-400',
    gradient: 'from-brand-500 via-flame-500 to-amber-400',
    title: 'Lavash tandir',
    text: 'Tandirda tayyorlangan maxsus lavash — 36 000 so‘m. Bir marta tatib ko‘rsangiz, qaytib so‘raysiz.',
    cta: { label: 'Lavashlarni ko‘rish', categoryId: 'lavash' },
  },
  {
    id: 'combo',
    label: 'Snek',
    emoji: '🍟',
    ring: 'from-amber-300 to-amber-600',
    gradient: 'from-amber-400 via-amber-500 to-flame-500',
    title: 'Kartoshka Fri — 12 000',
    text: 'Savatchada chegirmali taklif: Kartoshka Fri 15 000 o‘rniga 12 000 so‘m. Buyurtmani tasdiqlashdan oldin qo‘shish mumkin.',
    cta: { label: 'Sneklarni ko‘rish', categoryId: 'snaklar' },
  },
];

const STORY_DURATION_MS = 5200;

export function StoriesRail() {
  const openStory = useUiStore((state) => state.openStory);

  return (
    <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
      {STORIES.map((story, index) => (
        <button
          key={story.id}
          type="button"
          onClick={() => {
            hapticSelection();
            openStory(index);
          }}
          className="press flex w-[68px] shrink-0 flex-col items-center gap-1.5"
        >
          <span className={cn('rounded-full bg-gradient-to-br p-[2.5px]', story.ring)}>
            <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-[color:var(--app-bg)] text-[26px]">
              {story.emoji}
            </span>
          </span>
          <span className="w-full truncate text-center text-[11px] font-semibold">{story.label}</span>
        </button>
      ))}
    </div>
  );
}

export function StoryViewer() {
  const router = useRouter();
  const activeStory = useUiStore((state) => state.activeStory);
  const closeStory = useUiStore((state) => state.closeStory);
  const openStory = useUiStore((state) => state.openStory);
  const setActiveCategory = useUiStore((state) => state.setActiveCategory);

  const [progressKey, setProgressKey] = useState(0);
  const open = activeStory !== null;

  useLockBodyScroll(open);

  const next = useCallback(() => {
    if (activeStory === null) return;
    if (activeStory >= STORIES.length - 1) closeStory();
    else openStory(activeStory + 1);
  }, [activeStory, closeStory, openStory]);

  const prev = useCallback(() => {
    if (activeStory === null) return;
    if (activeStory === 0) closeStory();
    else openStory(activeStory - 1);
  }, [activeStory, closeStory, openStory]);

  useEffect(() => {
    if (!open) return;
    setProgressKey((key) => key + 1);
    const timer = setTimeout(next, STORY_DURATION_MS);
    return () => clearTimeout(timer);
  }, [open, activeStory, next]);

  useEffect(() => {
    if (!open) return;
    const detach = showBackButton(closeStory);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeStory();
      if (event.key === 'ArrowRight') next();
      if (event.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      detach();
    };
  }, [open, closeStory, next, prev]);

  if (activeStory === null) return null;
  const story = STORIES[activeStory];

  return (
    <div className="fixed inset-0 z-[65] flex flex-col bg-ink-900">
      <div className={cn('absolute inset-0 bg-gradient-to-br opacity-95', story.gradient)} />

      {/* Progress */}
      <div className="safe-top relative z-10 flex gap-1.5 px-3 pt-3">
        {STORIES.map((item, index) => (
          <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
            <span
              key={index === activeStory ? progressKey : `static-${index}`}
              className={cn(
                'block h-full origin-left bg-white',
                index < activeStory && 'w-full',
                index > activeStory && 'w-0',
              )}
              style={
                index === activeStory
                  ? {
                      animation: `story-progress ${STORY_DURATION_MS}ms linear forwards`,
                      width: '100%',
                    }
                  : undefined
              }
            />
          </span>
        ))}
      </div>

      <div className="relative z-10 flex items-center justify-between px-5 pt-3">
        <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
          MR. FooD
        </span>
        <button
          type="button"
          aria-label="Yopish"
          onClick={() => {
            hapticImpact('soft');
            closeStory();
          }}
          className="press flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm"
        >
          ✕
        </button>
      </div>

      {/* Tap zonalari */}
      <div className="relative flex flex-1">
        <button type="button" aria-label="Oldingi" onClick={prev} className="w-1/3" />
        <button type="button" aria-label="Keyingi" onClick={next} className="flex-1" />

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center text-white">
          <span className="animate-float mb-6 text-[88px] drop-shadow-xl" aria-hidden>
            {story.emoji}
          </span>
          <h2 className="mb-3 text-[27px] font-black leading-tight drop-shadow">{story.title}</h2>
          <p className="max-w-sm text-[15px] font-medium leading-relaxed text-white/90">{story.text}</p>
        </div>
      </div>

      {story.cta && (
        <div className="safe-bottom relative z-10 px-6 pb-4">
          <Button
            size="lg"
            fullWidth
            variant="glass"
            className="border-white/40 bg-white/90 text-ink-900"
            onClick={() => {
              setActiveCategory(story.cta!.categoryId);
              closeStory();
              router.push('/catalog');
            }}
          >
            {story.cta.label}
          </Button>
        </div>
      )}
    </div>
  );
}
