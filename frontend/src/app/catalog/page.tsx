'use client';

import { useMemo } from 'react';

import { ProductCard } from '@/components/catalog/ProductCard';
import { CategoryTabs, SearchBar } from '@/components/catalog/SearchBar';
import { SectionTitle, Skeleton } from '@/components/ui/GlassCard';
import { useDebounced } from '@/hooks';
import { allProducts, searchProducts, useMenuStore } from '@/store/menuStore';
import { useT } from '@/store/langStore';
import { useUiStore } from '@/store/uiStore';

export default function CatalogPage() {
  const { t, text } = useT();
  const menu = useMenuStore((state) => state.menu);
  const loading = useMenuStore((state) => state.loading);

  const searchQuery = useUiStore((state) => state.searchQuery);
  const activeCategory = useUiStore((state) => state.activeCategory);
  const debouncedQuery = useDebounced(searchQuery, 180);

  const products = useMemo(() => allProducts(menu), [menu]);

  const filtered = useMemo(() => {
    const byCategory =
      activeCategory === 'all' ? products : products.filter((product) => String(product.categoryId) === activeCategory);
    return searchProducts(byCategory, debouncedQuery);
  }, [products, activeCategory, debouncedQuery]);

  /** "Hammasi" + qidiruvsiz holatda kategoriyalar bo'yicha guruhlab ko'rsatamiz. */
  const grouped = activeCategory === 'all' && debouncedQuery.trim() === '';

  return (
    <div className="pt-1">
      <div className="sticky top-[72px] z-20 -mx-4 space-y-2 bg-[color:var(--app-bg)]/80 px-4 pb-2 pt-1 backdrop-blur-xl">
        <SearchBar resultCount={filtered.length} />
        <CategoryTabs />
      </div>

      {loading && !menu ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[218px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-16 flex flex-col items-center text-center">
          <span className="mb-3 text-[56px]" aria-hidden>
            🔍
          </span>
          <p className="mb-1 text-[16px] font-bold">{t('catalog.nothingFound')}</p>
          <p className="max-w-[16rem] text-[13px] text-muted">
            Boshqa nom bilan qidirib ko‘ring yoki kategoriyani almashtiring.
          </p>
        </div>
      ) : grouped ? (
        <div className="mt-4 space-y-6">
          {(menu?.categories ?? []).map((category) => (
            <section key={category.id}>
              <SectionTitle
                title={`${category.emoji} ${text(category.name, category.i18n)}`}
                subtitle={text(category.description, category.i18n, 'description')}
              />
              <div className="grid grid-cols-2 gap-3">
                {category.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
