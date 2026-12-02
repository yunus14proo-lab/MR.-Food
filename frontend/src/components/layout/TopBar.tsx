'use client';

import { useTelegramUser } from '@/hooks';
import { deliveryConfig } from '@/lib/delivery';
import { formatPrice } from '@/lib/format';
import { LANGUAGES, type Lang } from '@/lib/i18n';
import { hapticSelection } from '@/lib/telegram';
import { useLangStore } from '@/store/langStore';
import { useMenuStore } from '@/store/menuStore';

/** UZ / RU / EN almashtirgich — tanlov saqlanib qoladi. */
function LanguageSwitch() {
  const lang = useLangStore((state) => state.lang);
  const setLang = useLangStore((state) => state.setLang);

  return (
    <div
      role="group"
      aria-label="Til / Язык / Language"
      className="flex shrink-0 items-center gap-0.5 rounded-full bg-black/5 p-0.5 dark:bg-white/10"
    >
      {LANGUAGES.map((item) => {
        const active = item.code === lang;
        return (
          <button
            key={item.code}
            type="button"
            aria-pressed={active}
            title={item.label}
            onClick={() => {
              if (active) return;
              hapticSelection();
              void setLang(item.code as Lang);
            }}
            className={[
              'rounded-full px-2 py-1 text-[10px] font-bold uppercase transition-colors',
              active
                ? 'bg-gradient-to-br from-flame-500 to-brand-600 text-white shadow-sm'
                : 'text-muted hover:text-[color:var(--app-text)]',
            ].join(' ')}
          >
            {item.short}
          </button>
        );
      })}
    </div>
  );
}

export function TopBar() {
  const { user } = useTelegramUser();
  const source = useMenuStore((state) => state.source);
  const menu = useMenuStore((state) => state.menu);
  const lang = useLangStore((state) => state.lang);

  const config = deliveryConfig(menu);
  const notes = menu?.delivery?.notes?.[lang];
  // Zaxira matn (menyu hali yuklanmagan bo'lsa)
  const deliveryNote =
    notes?.short ??
    `${formatPrice(config.fee)} · ${formatPrice(config.freeFrom, false)}${
      lang === 'ru' ? ' сум — бесплатно' : lang === 'en' ? ' UZS — free' : " so'mdan bepul"
    }`;

  const greeting =
    lang === 'ru' ? 'Привет' : lang === 'en' ? 'Hi' : 'Salom';

  return (
    <header className="safe-top sticky top-0 z-30 px-4 pb-2 pt-3">
      <div className="glass-strong mx-auto flex max-w-lg items-center gap-2.5 rounded-4xl px-3.5 py-2.5 shadow-glass">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-flame-500 to-brand-600 text-lg shadow-lift">
          🍕
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-black leading-tight tracking-tight">
            MR. <span className="text-brand-500">FooD</span>
          </p>
          <p className="truncate text-[11px] font-medium text-muted">
            {user?.first_name ? `${greeting}, ${user.first_name}!` : deliveryNote}
          </p>
        </div>

        {source === 'mock' && (
          <span
            title="Backend ulanmagan — demo rejimi"
            className="shrink-0 rounded-full bg-amber-400/25 px-2 py-1 text-[10px] font-bold text-amber-600 dark:text-amber-300"
          >
            DEMO
          </span>
        )}

        <LanguageSwitch />
      </div>
    </header>
  );
}
