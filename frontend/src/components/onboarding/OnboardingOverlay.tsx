'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { useLockBodyScroll } from '@/hooks';
import { cn } from '@/lib/cn';
import { hapticImpact, hapticSelection } from '@/lib/telegram';
import { useLangStore, useT } from '@/store/langStore';
import { useOnboardingStore } from '@/store/onboardingStore';

type Localized = { uz: string; ru: string; en: string };

interface Slide {
  emoji: string;
  badge: Localized;
  title: Localized;
  text: Localized;
  bullets?: Localized[];
  gradient: string;
}

/**
 * Tanishtiruv slaydlari uch tilda. Yetkazib berish shartlari real qoidaga
 * mos: chegaragacha belgilangan narx, undan yuqorisiga bepul.
 */
const SLIDES: Slide[] = [
  {
    emoji: '🍕',
    badge: { uz: 'MR. FooD', ru: 'MR. FooD', en: 'MR. FooD' },
    title: {
      uz: 'MR. FooD’ga xush kelibsiz!',
      ru: 'Добро пожаловать в MR. FooD!',
      en: 'Welcome to MR. FooD!',
    },
    text: {
      uz: 'Issiq va sersuv pizzalar, mazali burgerlar, lavashlar — barchasi bir ilovada.',
      ru: 'Горячая пицца, сочные бургеры и вкусные лаваши — всё в одном приложении.',
      en: 'Hot pizzas, juicy burgers and tasty lavash — all in one app.',
    },
    gradient: 'from-flame-500 via-brand-500 to-brand-700',
  },
  {
    emoji: '🍔',
    badge: { uz: 'Assortiment', ru: 'Ассортимент', en: 'Menu' },
    title: {
      uz: '6 kategoriya, 25 ta taom',
      ru: '6 категорий, 25 блюд',
      en: '6 categories, 25 dishes',
    },
    text: {
      uz: 'Pizzalar 4 xil o‘lchamda, burgerlar, lavashlar, xaggi va nonburger, hot-doglar hamda sneklar.',
      ru: 'Пиццы в 4 размерах, бургеры, лаваши, хагги и нонбургер, хот-доги и снеки.',
      en: 'Pizzas in four sizes, burgers, lavash, haggi and nonburger, hot dogs and snacks.',
    },
    bullets: [
      { uz: '🍕 Pizza — 4 o‘lcham', ru: '🍕 Пицца — 4 размера', en: '🍕 Pizza — four sizes' },
      { uz: '🍔 Burgerlar va lavashlar', ru: '🍔 Бургеры и лаваши', en: '🍔 Burgers and lavash' },
      { uz: '🌭 Hot-dog va sneklar', ru: '🌭 Хот-доги и снеки', en: '🌭 Hot dogs and snacks' },
    ],
    gradient: 'from-amber-400 via-flame-500 to-brand-600',
  },
  {
    emoji: '🛵',
    badge: { uz: 'Yetkazib berish', ru: 'Доставка', en: 'Delivery' },
    title: {
      uz: '100 000 so‘mdan — BEPUL',
      ru: 'От 100 000 сум — БЕСПЛАТНО',
      en: 'Free from 100,000 UZS',
    },
    text: {
      uz: 'Yetkazib berish 5 000 so‘m. Buyurtma 100 000 so‘m va undan yuqori bo‘lsa — mutlaqo bepul.',
      ru: 'Доставка 5 000 сум. При заказе от 100 000 сум — совершенно бесплатно.',
      en: 'Delivery costs 5,000 UZS. Orders of 100,000 UZS or more ship free.',
    },
    bullets: [
      { uz: '🛵 Yetkazish: 5 000 so‘m', ru: '🛵 Доставка: 5 000 сум', en: '🛵 Delivery: 5,000 UZS' },
      { uz: '🎁 100 000 so‘mdan bepul', ru: '🎁 От 100 000 сум бесплатно', en: '🎁 Free from 100,000 UZS' },
      { uz: '🏪 Olib ketish — doimo bepul', ru: '🏪 Самовывоз — всегда бесплатно', en: '🏪 Pickup is always free' },
    ],
    gradient: 'from-emerald-400 via-amber-400 to-flame-500',
  },
  {
    emoji: '⚡',
    badge: { uz: '3 qadam', ru: '3 шага', en: '3 steps' },
    title: {
      uz: 'Buyurtma 1 daqiqada',
      ru: 'Заказ за одну минуту',
      en: 'Order in a minute',
    },
    text: {
      uz: 'Taomni tanlang → savatchaga qo‘shing → ma’lumotlarni yuboring. Tamom!',
      ru: 'Выберите блюдо → добавьте в корзину → отправьте данные. Готово!',
      en: 'Pick a dish → add it to the cart → send your details. Done!',
    },
    bullets: [
      { uz: '1️⃣ Menyudan tanlang', ru: '1️⃣ Выберите из меню', en: '1️⃣ Choose from the menu' },
      { uz: '2️⃣ Savatchani tekshiring', ru: '2️⃣ Проверьте корзину', en: '2️⃣ Check your cart' },
      { uz: '3️⃣ Buyurtmani yuboring', ru: '3️⃣ Отправьте заказ', en: '3️⃣ Send the order' },
    ],
    gradient: 'from-brand-400 via-flame-500 to-amber-500',
  },
];

export function OnboardingOverlay() {
  const lang = useLangStore((state) => state.lang);
  const { t } = useT();
  const visible = useOnboardingStore((state) => state.visible);
  const hydrated = useOnboardingStore((state) => state.hydrated);
  const complete = useOnboardingStore((state) => state.complete);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);

  useLockBodyScroll(visible);

  const scrollTo = useCallback((next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(next, SLIDES.length - 1));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' });
    setIndex(clamped);
    hapticSelection();
  }, []);

  useEffect(() => {
    if (!visible) setIndex(0);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') scrollTo(index + 1);
      if (event.key === 'ArrowLeft') scrollTo(index - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, index, scrollTo]);

  if (!hydrated || !visible) return null;

  const isLast = index === SLIDES.length - 1;

  const finish = () => {
    hapticImpact('medium');
    void complete();
  };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[color:var(--app-bg)]">
      {/* Fon nurlari */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-16 top-10 h-56 w-56 rounded-full bg-flame-500/30 blur-3xl" />
        <div className="absolute -right-10 top-1/3 h-64 w-64 rounded-full bg-amber-400/25 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-56 w-56 rounded-full bg-brand-500/25 blur-3xl" />
      </div>

      <div className="safe-top flex items-center justify-between px-5 pt-4">
        <span className="text-sm font-black tracking-tight">
          MR. <span className="text-brand-500">FooD</span>
        </span>
        <button
          type="button"
          onClick={finish}
          className="press rounded-full px-3 py-1.5 text-[13px] font-semibold text-muted"
        >
          {t('onb.skip')}
        </button>
      </div>

      {/* Slaydlar — yonboshga suriladi (swipe) */}
      <div
        ref={trackRef}
        onScroll={(event) => {
          const track = event.currentTarget;
          const next = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
          if (next !== index) setIndex(next);
        }}
        className="no-scrollbar flex flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
      >
        {SLIDES.map((slide, slideIndex) => (
          <section
            key={slide.title.uz}
            className="flex h-full w-full shrink-0 snap-start snap-always flex-col items-center justify-center px-7"
          >
            <div
              className={cn(
                'relative mb-7 flex h-44 w-44 items-center justify-center rounded-5xl bg-gradient-to-br shadow-lift',
                slide.gradient,
                slideIndex === index && 'animate-pop',
              )}
            >
              <span className="animate-float text-[76px] drop-shadow-lg" aria-hidden>
                {slide.emoji}
              </span>
              <span className="absolute -right-3 -top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-brand-600 shadow-glass">
                {slide.badge[lang]}
              </span>
            </div>

            <h2 className="mb-2.5 text-center text-[26px] font-black leading-tight tracking-tight">{slide.title[lang]}</h2>
            <p className="mb-5 max-w-xs text-center text-[15px] leading-relaxed text-muted">{slide.text[lang]}</p>

            {slide.bullets && (
              <ul className="glass w-full max-w-xs space-y-2 rounded-4xl p-4">
                {slide.bullets.map((bullet) => (
                  <li key={bullet.uz} className="text-[14px] font-semibold">
                    {bullet[lang]}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* Indikator + tugmalar */}
      <div className="safe-bottom px-6 pb-4">
        <div className="mb-5 flex items-center justify-center gap-2">
          {SLIDES.map((slide, dotIndex) => (
            <button
              key={slide.title.uz}
              type="button"
              aria-label={`${dotIndex + 1}-slayd`}
              onClick={() => scrollTo(dotIndex)}
              className={cn(
                'h-2 rounded-full transition-all duration-300',
                dotIndex === index ? 'w-7 bg-brand-500' : 'w-2 bg-ink-300/50',
              )}
            />
          ))}
        </div>

        {isLast ? (
          <Button size="lg" fullWidth onClick={finish} rightIcon={<span aria-hidden>→</span>}>
            {t('onb.start')}
          </Button>
        ) : (
          <div className="flex gap-3">
            <Button variant="glass" size="lg" onClick={finish} className="flex-1">
              {t('onb.later')}
            </Button>
            <Button size="lg" className="flex-[1.6]" onClick={() => scrollTo(index + 1)}>
              {t('onb.next')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
