/**
 * Lokal (demo) menyu — backend'dagi `src/data/menu.js` ning aynan nusxasi.
 *
 * Maqsad: NEXT_PUBLIC_API_URL hali ulanmagan bo'lsa ham ilovani to'liq
 * sinab ko'rish mumkin bo'lsin. Backend ulangach `services/api.ts`
 * avtomatik `GET /api/menu` ga o'tadi.
 */

import type { Menu, MenuCategory, PizzaSize, Product } from '@/types';

export const CURRENCY = "so'm";

export const PIZZA_SIZES: PizzaSize[] = [
  { id: 'kichik', label: 'Kichik', shortLabel: 'S', diameter: '25 sm', slices: 6 },
  { id: 'orta', label: "O'rta", shortLabel: 'M', diameter: '30 sm', slices: 8 },
  { id: 'katta', label: 'Katta', shortLabel: 'L', diameter: '35 sm', slices: 10 },
  { id: 'family', label: 'Family', shortLabel: 'XL', diameter: '45 sm', slices: 12 },
];

type RawItem = {
  id: string;
  name: string;
  price?: number;
  prices?: number[];
  description?: string;
};

type RawCategory = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  sortOrder: number;
  sizes?: PizzaSize[];
  items: RawItem[];
};

const RAW_CATEGORIES: RawCategory[] = [
  {
    id: 'hot-dog',
    name: 'Hot-dog',
    emoji: '🌭',
    description: 'Issiq va mazali xotdoglar',
    sortOrder: 1,
    items: [
      { id: 'xotdog-canada-oddiy', name: 'Xotdog canada oddiy', price: 13000, description: 'Canada sosiskasi, yumshoq non va maxsus sous' },
      { id: 'xotdog-canada-ikktali', name: 'Xotdog canada ikktali', price: 15000, description: 'Ikki sosiska, ikki barobar lazzat' },
      { id: 'xotdog-oddiy', name: 'Xotdog oddiy', price: 12000, description: 'Klassik xotdog — tez va to’yimli' },
      { id: 'xotdog-ikktali', name: 'Xotdog ikktali', price: 14000, description: 'Ikkita sosiska bilan to’ldirilgan' },
      { id: 'xotdog-sirli', name: 'Xotdog sirli', price: 15000, description: 'Erigan pishloq qatlami bilan' },
      { id: 'big-xotdog', name: 'Big xotdog', price: 20000, description: 'Katta o’lcham, kuchli ishtaha uchun' },
    ],
  },
  {
    id: 'xaggi-nonburger',
    name: 'Xaggi va Nonburger',
    emoji: '🥙',
    description: 'To’q va to’yimli taomlar',
    sortOrder: 2,
    items: [
      { id: 'xaggi-kichkina', name: 'Xaggi kichkina', price: 20000, description: 'Yengil tushlik uchun ideal' },
      { id: 'xaggi-katta', name: 'Xaggi katta', price: 30000, description: 'To’yimli xaggi, ikki kishiga yetadi' },
      { id: 'nonburger-katta', name: 'Nonburger katta', price: 30000, description: 'Tandir non ichida sersuv kotlet' },
      { id: 'nonburger-kichik', name: 'Nonburger kichik', price: 25000, description: 'Kichik, lekin to’yimli nonburger' },
      { id: 'nonburger-sirli', name: 'Nonburger sirli', price: 35000, description: 'Qo’shimcha pishloq bilan' },
    ],
  },
  {
    id: 'lavash',
    name: 'Lavash',
    emoji: '🌯',
    description: 'Mazali lavashlar',
    sortOrder: 3,
    items: [
      { id: 'lavash-katta', name: 'Lavash katta', price: 30000, description: 'Go’sht, kartoshka fri va sous to’ldirilgan' },
      { id: 'lavash-kichik', name: 'Lavash kichik', price: 25000, description: 'Tez tushlik uchun ixcham lavash' },
      { id: 'lavash-sirli', name: 'Lavash sirli', price: 35000, description: 'Erigan pishloqli lavash' },
      { id: 'lavash-tandir', name: 'Lavash tandir', price: 36000, description: 'Tandirda tayyorlangan maxsus lavash' },
    ],
  },
  {
    id: 'burgerlar',
    name: 'Burgerlar',
    emoji: '🍔',
    description: 'Sersuv burgerlar',
    sortOrder: 4,
    items: [
      { id: 'gamburger-oddiy', name: 'Gamburger oddiy', price: 30000, description: 'Klassik gamburger, yangi sabzavotlar bilan' },
      { id: 'cheeze-burger', name: 'Cheeze burger', price: 35000, description: 'Cheddar pishloq erigan kotlet ustida' },
      { id: 'big-burger', name: 'Big burger', price: 40000, description: 'Ikki qatlam kotlet — chinakam ishtaha' },
      { id: 'bigburger-cheeze', name: 'Bigburger cheeze', price: 48000, description: 'Ikki kotlet, ikki pishloq, maxsus sous' },
    ],
  },
  {
    id: 'snaklar',
    name: 'Snaklar',
    emoji: '🍟',
    description: 'Yengil gazaklar',
    sortOrder: 5,
    items: [{ id: 'kartoshka-fri', name: 'Kartoshka Fri', price: 15000, description: 'Qarsildoq, iliq va tuzli' }],
  },
  {
    id: 'pizzalar',
    name: 'Pizzalar',
    emoji: '🍕',
    description: 'Issiq va sersuv pizzalar — 4 xil o’lchamda',
    sortOrder: 6,
    sizes: PIZZA_SIZES,
    items: [
      { id: 'pizza-peperoni', name: 'Pizza peperoni', prices: [50000, 70000, 85000, 120000], description: 'Achchiqroq peperoni va mozzarella' },
      { id: 'pizza-miyasnoy', name: 'Pizza miyasnoy', prices: [50000, 70000, 85000, 120000], description: 'Go’shtga boy to’ldirma' },
      { id: 'pizza-margarita', name: 'Pizza margarita', prices: [50000, 65000, 80000, 100000], description: 'Klassika: pomidor, mozzarella, rayhon' },
      { id: 'pizza-indeyka', name: 'Pizza indeyka', prices: [50000, 70000, 85000, 120000], description: 'Kurka go’shti va yumshoq pishloq' },
      { id: 'pizza-assarti', name: 'Pizza assarti', prices: [55000, 70000, 85000, 120000], description: 'Barchasidan biroz — eng mashhur tanlov' },
    ],
  },
];

export const ORDER_BUMP_OFFERS = [
  {
    id: 'bump-kartoshka-fri',
    productId: 'kartoshka-fri',
    label: 'Kartoshka Fri qo’shish',
    description: 'Qarsildoq Kartoshka Fri — chegirmali narxda',
    bumpPrice: 12000,
    originalPrice: 15000,
    maxQuantity: 3,
    badge: '-20%',
  },
  {
    id: 'bump-xotdog-oddiy',
    productId: 'xotdog-oddiy',
    label: 'Xotdog oddiy qo’shish',
    description: 'Issiq xotdog — chegirmali narxda',
    bumpPrice: 10000,
    originalPrice: 12000,
    maxQuantity: 3,
    badge: '-17%',
  },
];

function buildCategories(): MenuCategory[] {
  return RAW_CATEGORIES.map((category) => {
    const sizes = category.sizes ?? null;

    const items: Product[] = category.items.map((item) => {
      const hasSizes = Array.isArray(item.prices) && item.prices.length > 0;
      const prices = hasSizes ? (item.prices as number[]) : [item.price as number];

      return {
        id: item.id,
        name: item.name,
        categoryId: category.id,
        categoryName: category.name,
        description: item.description ?? '',
        image: `/images/mr-food/${category.id}/${item.id}.jpg`,
        currency: CURRENCY,
        hasSizes,
        price: hasSizes ? null : (item.price as number),
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        variants: hasSizes
          ? (item.prices as number[]).map((price, index) => {
              const size = (sizes ?? PIZZA_SIZES)[index] ?? PIZZA_SIZES[index];
              return {
                sizeId: size.id,
                sizeLabel: size.label,
                shortLabel: size.shortLabel,
                diameter: size.diameter,
                slices: size.slices,
                price,
              };
            })
          : [],
        isAvailable: true,
      };
    });

    return {
      id: category.id,
      name: category.name,
      emoji: category.emoji,
      description: category.description,
      sortOrder: category.sortOrder,
      image: `/images/mr-food/categories/${category.id}.jpg`,
      sizes,
      itemsCount: items.length,
      items,
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function buildMockMenu(): Menu {
  const categories = buildCategories();
  const productIndex = new Map<string, Product>();
  for (const category of categories) for (const item of category.items) productIndex.set(item.id, item);

  const offers = ORDER_BUMP_OFFERS.map((offer) => {
    const product = productIndex.get(offer.productId);
    return {
      ...offer,
      productName: product?.name ?? offer.productId,
      image: product?.image ?? '',
      price: offer.bumpPrice,
      saving: Math.max(0, offer.originalPrice - offer.bumpPrice),
      currency: CURRENCY,
    };
  });

  return {
    brand: {
      name: 'MR. FooD',
      tagline: 'Issiq pizzalar, sersuv burgerlar va mazali lavashlar',
      phone: null,
      workHours: '09:00 - 23:00',
      currency: CURRENCY,
      miniAppUrl: null,
    },
    delivery: {
      // Demo rejimi ham backend bilan bir xil qoidada ishlaydi:
      // 100 000 so'mgacha — 5 000 so'm, undan yuqori — bepul.
      fee: 5000,
      freeFrom: 100_000,
      isFree: false,
      freeDeliveryNote: "Yetkazib berish 5 000 so'm · 100 000 so'mdan bepul",
      notes: {
        uz: {
          short: "Yetkazib berish 5 000 so'm · 100 000 so'mdan bepul",
          fee: "Yetkazib berish — 5 000 so'm",
          free: "100 000 so'mdan yuqori buyurtmalarga yetkazib berish BEPUL",
          badge: 'Bepul yetkazish',
        },
        ru: {
          short: 'Доставка 5 000 сум · от 100 000 сум бесплатно',
          fee: 'Доставка — 5 000 сум',
          free: 'При заказе от 100 000 сум доставка БЕСПЛАТНО',
          badge: 'Бесплатная доставка',
        },
        en: {
          short: 'Delivery 5 000 UZS · free from 100 000 UZS',
          fee: 'Delivery — 5 000 UZS',
          free: 'Orders from 100 000 UZS get FREE delivery',
          badge: 'Free delivery',
        },
      },
      minOrderAmount: 0,
      defaultZoneId: 'boston',
      zones: [{ id: 'boston', name: "Bo'ston", fee: 5000, isDefault: true }],
      types: [
        { id: 'delivery', name: 'Yetkazib berish', isDefault: true },
        { id: 'pickup', name: 'Olib ketish', fee: 0 },
      ],
    },
    paymentMethods: [
      { id: 'cash', name: 'Naqd pul', isDefault: true },
      { id: 'card', name: 'Karta (kuryerga)' },
      { id: 'click', name: 'Click / Payme' },
    ],
    orderBump: {
      enabled: true,
      title: 'Buyurtmangizga qo’shimcha qo’shamizmi?',
      subtitle: 'Faqat hozir — chegirmali narxda',
      i18n: {
        ru: { title: 'Добавим кое-что к заказу?', subtitle: 'Только сейчас — со скидкой' },
        en: { title: 'Add something to your order?', subtitle: 'Right now — at a discount' },
      },
      offers,
    },
    pizzaSizes: PIZZA_SIZES,
    categories,
    totalItems: categories.reduce((sum, category) => sum + category.items.length, 0),
  };
}

export const MOCK_MENU: Menu = buildMockMenu();
