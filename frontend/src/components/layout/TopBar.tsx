'use client';

import { useTelegramUser } from '@/hooks';
import { useMenuStore } from '@/store/menuStore';

export function TopBar() {
  const { user } = useTelegramUser();
  const source = useMenuStore((state) => state.source);

  return (
    <header className="safe-top sticky top-0 z-30 px-4 pb-2 pt-3">
      <div className="glass-strong mx-auto flex max-w-lg items-center gap-3 rounded-4xl px-4 py-2.5 shadow-glass">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-flame-500 to-brand-600 text-lg shadow-lift">
          🍕
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-black leading-tight tracking-tight">
            MR. <span className="text-brand-500">FooD</span>
          </p>
          <p className="truncate text-[11px] font-medium text-muted">
            {user?.first_name ? `Salom, ${user.first_name}!` : "Bo'ston ichida bepul yetkazish"}
          </p>
        </div>

        {source === 'mock' && (
          <span
            title="Backend ulanmagan — demo rejimi"
            className="shrink-0 rounded-full bg-amber-400/25 px-2.5 py-1 text-[10px] font-bold text-amber-600 dark:text-amber-300"
          >
            DEMO
          </span>
        )}

        <span
          title="Bo'ston ichida bepul yetkazib berish"
          className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-300"
        >
          🛵 Bepul
        </span>
      </div>
    </header>
  );
}
