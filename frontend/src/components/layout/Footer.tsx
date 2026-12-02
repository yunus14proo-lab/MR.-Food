'use client';

import { useT } from '@/store/langStore';

/**
 * Instagram ikonkasi — inline SVG (tashqi kutubxona yoki rasm kerak emas).
 * `currentColor` ishlatilgani uchun havolaning rangini meros qilib oladi,
 * ya'ni hover'da matn bilan birga yorqinlashadi.
 */
function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="h-[13px] w-[13px] shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Mualliflik havolasi — sahifaning eng pastida.
 *
 * Joylashuvi: asosiy kontent oqimining oxirida, ya'ni menyu kartochkalari,
 * savat va buyurtma tugmalaridan keyin. Fixed emas, shuning uchun hech qanday
 * tugmani yoki kontentni to'smaydi; pastki menyu uchun joy `providers.tsx`
 * dagi `pb-[150px]` hisobiga allaqachon ajratilgan.
 */
export function Footer() {
  const { t } = useT();

  return (
    <footer className="mt-8 px-4 pb-1 text-center">
      {/*
        Sokin ko'rinish: loyihaning `text-muted` rangi + 0.7 shaffoflik.
        Shaffoflik <p> da emas, matn va havolada alohida — shunda havola
        hover'da to'liq yorqinlashadi (ota-element opacity'si cheklamaydi).
      */}
      <p className="text-[11px] leading-relaxed">
        <span className="text-muted opacity-70">{t('footer.madeBy')} </span>
        <a
          href="https://instagram.com/yunus.tma"
          target="_blank"
          rel="noopener noreferrer"
          /*
            `inline-flex` + `align-middle` — ikonka matn bilan bir qatorda,
            vertikal markazda turadi va qator balandligini buzmaydi.
          */
          className="text-muted inline-flex items-center gap-1 align-middle font-semibold opacity-70 underline-offset-2 transition hover:text-brand-500 hover:underline hover:opacity-100 focus-visible:underline focus-visible:opacity-100"
        >
          @yunus.tma
          <InstagramIcon />
        </a>
      </p>
    </footer>
  );
}
