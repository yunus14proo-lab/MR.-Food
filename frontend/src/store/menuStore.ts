'use client';

import { create } from 'zustand';

import { fetchMenu } from '@/services/api';
import type { DataSource, Menu, Product } from '@/types';

interface MenuState {
  menu: Menu | null;
  source: DataSource | null;
  fallbackReason: string | null;
  loading: boolean;
  loaded: boolean;

  load: (force?: boolean) => Promise<void>;
}

export const useMenuStore = create<MenuState>((set, get) => ({
  menu: null,
  source: null,
  fallbackReason: null,
  loading: false,
  loaded: false,

  load: async (force = false) => {
    if (get().loading) return;
    if (get().loaded && !force) return;

    set({ loading: true });
    const result = await fetchMenu();
    set({
      menu: result.menu,
      source: result.source,
      fallbackReason: result.fallbackReason ?? null,
      loading: false,
      loaded: true,
    });
  },
}));

/* ------------------------------- Yordamchilar ------------------------------- */

export function allProducts(menu: Menu | null): Product[] {
  if (!menu) return [];
  return menu.categories.flatMap((category) => category.items);
}

export function findProduct(menu: Menu | null, productId: string): Product | null {
  return allProducts(menu).find((product) => product.id === productId) ?? null;
}

/** Katalogdagi filtr tugmalari — talab qilingan tartib va nomlar bilan. */
/**
 * Katalog filtrlari. `label` — o'zbekcha nom (zaxira), `i18n` esa ruscha va
 * inglizcha nomlar. "Hammasi" tugmasi lug'atdagi `common.all` dan olinadi.
 */
export const CATEGORY_FILTERS: Array<{
  id: string;
  label: string;
  emoji: string;
  i18n?: { ru: string; en: string };
}> = [
  { id: 'all', label: 'Hammasi', emoji: '✨', i18n: { ru: 'Все', en: 'All' } },
  { id: 'pizzalar', label: 'Pizza', emoji: '🍕', i18n: { ru: 'Пицца', en: 'Pizza' } },
  { id: 'burgerlar', label: 'Burgerlar', emoji: '🍔', i18n: { ru: 'Бургеры', en: 'Burgers' } },
  { id: 'lavash', label: 'Lavash', emoji: '🌯', i18n: { ru: 'Лаваш', en: 'Lavash' } },
  {
    id: 'xaggi-nonburger',
    label: 'Xaggi & Nonburger',
    emoji: '🥙',
    i18n: { ru: 'Хагги и Нонбургер', en: 'Haggi & Nonburger' },
  },
  { id: 'hot-dog', label: 'Hot-dog', emoji: '🌭', i18n: { ru: 'Хот-доги', en: 'Hot dogs' } },
  { id: 'snaklar', label: 'Sneklar', emoji: '🍟', i18n: { ru: 'Снеки', en: 'Snacks' } },
];

/** Jonli qidiruv: nom, kategoriya va izoh bo'yicha. */
export function searchProducts(products: Product[], query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;

  const words = q.split(/\s+/);
  return products.filter((product) => {
    const haystack = `${product.name} ${product.categoryName} ${product.description}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

/** Bosh sahifadagi "ommabop taomlar" ro'yxati. */
export const POPULAR_IDS = [
  'pizza-assarti',
  'bigburger-cheeze',
  'lavash-tandir',
  'pizza-peperoni',
  'big-xotdog',
  'kartoshka-fri',
];

export function popularProducts(menu: Menu | null): Product[] {
  const products = allProducts(menu);
  const byId = new Map(products.map((product) => [product.id, product]));
  const picked = POPULAR_IDS.map((id) => byId.get(id)).filter((product): product is Product => Boolean(product));
  return picked.length > 0 ? picked : products.slice(0, 6);
}
