'use strict';

/**
 * MR. FooD — menyu katalogi (yagona haqiqat manbasi / single source of truth).
 *
 * Narxlar faqat shu fayldan olinadi. Frontend yuborgan narxlarga ISHONILMAYDI —
 * POST /api/orders har bir qatorni shu katalog bo'yicha qayta hisoblaydi.
 *
 * Barcha narxlar — so'm (butun son).
 */

const CURRENCY = "so'm";

/** Pizzalar uchun 4 ta o'lcham (narx massivi tartibi bilan bir xil). */
const PIZZA_SIZES = [
  { id: 'kichik', label: 'Kichik', shortLabel: 'S', diameter: '25 sm', slices: 6 },
  { id: 'orta', label: "O'rta", shortLabel: 'M', diameter: '30 sm', slices: 8 },
  { id: 'katta', label: 'Katta', shortLabel: 'L', diameter: '35 sm', slices: 10 },
  { id: 'family', label: 'Family', shortLabel: 'XL', diameter: '45 sm', slices: 12 },
];

/**
 * Kategoriyalar va mahsulotlar.
 *   price  -> bir xil o'lchamli mahsulot narxi
 *   prices -> 4 o'lchamli pizza narxlari (PIZZA_SIZES tartibida)
 */
const RAW_CATEGORIES = [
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
    description: 'To\u2019q va to\u2019yimli taomlar',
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
    items: [
      { id: 'kartoshka-fri', name: 'Kartoshka Fri', price: 15000, description: 'Qarsildoq, iliq va tuzli' },
    ],
  },
  {
    id: 'pizzalar',
    name: 'Pizzalar',
    emoji: '🍕',
    description: 'Issiq va sersuv pizzalar — 4 xil o\u2019lchamda',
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

/**
 * Order Bump — buyurtmani tasdiqlashdan oldin taklif qilinadigan qo'shimcha.
 * bumpPrice serverda qat'iy tekshiriladi (frontend o'zgartira olmaydi).
 */
const ORDER_BUMP = {
  enabled: true,
  title: 'Buyurtmangizga qo\u2019shimcha qo\u2019shamizmi?',
  subtitle: 'Faqat hozir — chegirmali narxda',
  offers: [
    {
      id: 'bump-kartoshka-fri',
      productId: 'kartoshka-fri',
      label: 'Kartoshka Fri qo\u2019shish',
      description: 'Qarsildoq Kartoshka Fri — chegirmali narxda',
      bumpPrice: 12000,
      maxQuantity: 3,
      badge: '-20%',
    },
    {
      id: 'bump-xotdog-oddiy',
      productId: 'xotdog-oddiy',
      label: 'Xotdog oddiy qo\u2019shish',
      description: 'Issiq xotdog — chegirmali narxda',
      bumpPrice: 10000,
      maxQuantity: 3,
      badge: '-17%',
    },
  ],
};

/**
 * Yetkazib berish hududlari.
 * Narx `src/config/env.js` dagi delivery.fee / delivery.freeFrom orqali
 * hisoblanadi: summa chegaradan kam bo'lsa `fee`, aks holda BEPUL.
 */
const DELIVERY_ZONES = [
  {
    id: 'boston',
    name: "Bo'ston",
    isDefault: true,
  },
];

const DELIVERY_TYPES = [
  { id: 'delivery', name: 'Yetkazib berish', isDefault: true },
  { id: 'pickup', name: 'Olib ketish', fee: 0 },
];

const PAYMENT_METHODS = [
  { id: 'cash', name: 'Naqd pul', isDefault: true },
  { id: 'card', name: 'Karta (kuryerga)' },
  { id: 'click', name: 'Click / Payme' },
];

module.exports = {
  CURRENCY,
  PIZZA_SIZES,
  RAW_CATEGORIES,
  ORDER_BUMP,
  DELIVERY_ZONES,
  DELIVERY_TYPES,
  PAYMENT_METHODS,
};
