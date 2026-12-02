'use client';

import { useT } from '@/store/langStore';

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
          className="text-muted font-semibold opacity-70 underline-offset-2 transition hover:text-brand-500 hover:underline hover:opacity-100 focus-visible:underline focus-visible:opacity-100"
        >
          @yunus.tma
        </a>
      </p>
    </footer>
  );
}
