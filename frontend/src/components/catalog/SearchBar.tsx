'use client';

import { cn } from '@/lib/cn';
import { hapticSelection } from '@/lib/telegram';
import { CATEGORY_FILTERS } from '@/store/menuStore';
import { useT } from '@/store/langStore';
import { useUiStore } from '@/store/uiStore';

export function SearchBar({ resultCount }: { resultCount?: number }) {
  const { t } = useT();
  const searchQuery = useUiStore((state) => state.searchQuery);
  const setSearchQuery = useUiStore((state) => state.setSearchQuery);

  return (
    <div className="glass flex items-center gap-2 rounded-4xl px-4 py-2.5">
      <span className="text-[17px] text-muted" aria-hidden>
        🔍
      </span>

      <input
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder={t('catalog.searchPlaceholder')}
        inputMode="search"
        className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-300"
      />

      {searchQuery.length > 0 && (
        <>
          {typeof resultCount === 'number' && (
            <span className="shrink-0 text-[11px] font-bold text-muted">{resultCount} ta</span>
          )}
          <button
            type="button"
            aria-label="Tozalash"
            onClick={() => setSearchQuery('')}
            className="press flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/5 text-sm dark:bg-white/10"
          >
            ✕
          </button>
        </>
      )}
    </div>
  );
}

export function CategoryTabs() {
  const { lang } = useT();
  const activeCategory = useUiStore((state) => state.activeCategory);
  const setActiveCategory = useUiStore((state) => state.setActiveCategory);

  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
      {CATEGORY_FILTERS.map((filter) => {
        const active = filter.id === activeCategory;
        return (
          <button
            key={filter.id}
            type="button"
            onClick={() => {
              hapticSelection();
              setActiveCategory(filter.id);
            }}
            className={cn(
              'press flex shrink-0 items-center gap-1.5 rounded-3xl px-3.5 py-2 text-[13px] font-bold transition-all',
              active
                ? 'bg-gradient-to-br from-flame-500 to-brand-600 text-white shadow-lift'
                : 'glass text-[color:var(--app-text)]',
            )}
          >
            <span aria-hidden>{filter.emoji}</span>
            {lang === 'uz' ? filter.label : (filter.i18n?.[lang] ?? filter.label)}
          </button>
        );
      })}
    </div>
  );
}
