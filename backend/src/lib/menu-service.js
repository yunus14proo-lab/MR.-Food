'use strict';

const { env } = require('../config/env');
const {
  CURRENCY,
  PIZZA_SIZES,
  ORDER_BUMP,
  DELIVERY_ZONES,
  DELIVERY_TYPES,
  PAYMENT_METHODS,
} = require('../data/menu');
// Kategoriyalar statik fayldan EMAS, menu-store'dan olinadi:
// baza to'ldirilgan bo'lsa — bazadan, aks holda statik menyudan.
const menuStore = require('./menu-store');

const IMAGE_ROOT = '/images/mr-food';

function imagePath(categoryId, productId) {
  const relative = `${IMAGE_ROOT}/${categoryId}/${productId}.jpg`;
  return env.brand.imageBaseUrl ? `${env.brand.imageBaseUrl}${relative}` : relative;
}

function categoryImagePath(categoryId) {
  const relative = `${IMAGE_ROOT}/categories/${categoryId}.jpg`;
  return env.brand.imageBaseUrl ? `${env.brand.imageBaseUrl}${relative}` : relative;
}

/**
 * Mahsulot rasmi: admin biriktirgan URL (tashqi manzil yoki bazadagi
 * /api/images/<id>) bo'lsa o'shani, aks holda an'anaviy yo'lni qaytaradi.
 */
function resolveImage(imageUrl, categoryId, productId) {
  const value = String(imageUrl || '').trim();
  if (!value) return imagePath(categoryId, productId);
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('/')) {
    return env.brand.imageBaseUrl ? `${env.brand.imageBaseUrl}${value}` : value;
  }
  return value;
}

/** Katalogni bir marta qurib, keshda saqlaydi. */
function buildCatalog() {
  const categories = menuStore.getCategories().map((category) => {
    const sizes = category.sizes || null;

    const items = category.items.map((item) => {
      // Mahsulotning o'z o'lchamlari (bazadan kelganda) ustun turadi
      const itemSizes = item.sizes || sizes;
      const hasSizes = Array.isArray(item.prices) && item.prices.length > 0;

      const variants = hasSizes
        ? item.prices.map((price, index) => {
            const size =
              (itemSizes && itemSizes[index]) ||
              PIZZA_SIZES[index] || { id: `size-${index + 1}`, label: `#${index + 1}` };
            return {
              sizeId: size.id,
              sizeLabel: size.label,
              shortLabel: size.shortLabel,
              diameter: size.diameter,
              slices: size.slices,
              price,
            };
          })
        : [];

      const prices = hasSizes ? item.prices : [item.price];

      return {
        id: item.id,
        name: item.name,
        categoryId: category.id,
        categoryName: category.name,
        description: item.description || '',
        // Admin panelda biriktirilgan rasm ustun turadi (bazadagi rasm yoki tashqi URL),
        // bo'lmasa — an'anaviy /images/mr-food/... yo'li.
        image: resolveImage(item.imageUrl, category.id, item.id),
        imageUrl: item.imageUrl || null,
        currency: CURRENCY,
        hasSizes,
        price: hasSizes ? null : item.price,
        minPrice: Math.min.apply(null, prices),
        maxPrice: Math.max.apply(null, prices),
        variants,
        isAvailable: item.isAvailable !== false,
      };
    });

    return {
      id: category.id,
      name: category.name,
      emoji: category.emoji || '',
      description: category.description || '',
      sortOrder: category.sortOrder === undefined ? 99 : category.sortOrder,
      image: categoryImagePath(category.id),
      sizes: sizes || null,
      itemsCount: items.length,
      items,
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder);

  // Tez qidirish uchun indeks
  const productIndex = new Map();
  for (const category of categories) {
    for (const item of category.items) {
      productIndex.set(item.id, { item, category });
    }
  }

  const bumpOffers = ORDER_BUMP.offers
    .map((offer) => {
      const found = productIndex.get(offer.productId);
      if (!found) return null;
      const item = found.item;
      const originalPrice = item.hasSizes ? item.minPrice : item.price;
      return Object.assign({}, offer, {
        productName: item.name,
        image: item.image,
        originalPrice,
        price: offer.bumpPrice,
        saving: Math.max(0, originalPrice - offer.bumpPrice),
        currency: CURRENCY,
        maxQuantity: offer.maxQuantity === undefined ? 1 : offer.maxQuantity,
      });
    })
    .filter(Boolean);

  const defaultZone = DELIVERY_ZONES.find((zone) => zone.isDefault) || DELIVERY_ZONES[0];

  const bumpIndex = new Map();
  for (const offer of bumpOffers) {
    bumpIndex.set(offer.id, offer);
    bumpIndex.set(offer.productId, offer);
  }

  return {
    brand: {
      name: env.brand.name,
      tagline: 'Issiq pizzalar, sersuv burgerlar va mazali lavashlar',
      phone: env.brand.phone || null,
      workHours: env.brand.workHours,
      currency: CURRENCY,
      miniAppUrl: env.miniAppUrlIsValid ? env.miniAppUrl : null,
    },
    delivery: {
      // Bo'ston ichida bepul yetkazib berish
      fee: env.delivery.fee,
      isFree: env.delivery.fee === 0,
      freeDeliveryNote: "Bo'ston ichida bepul yetkazib berish",
      minOrderAmount: env.delivery.minOrderAmount,
      defaultZoneId: defaultZone.id,
      zones: DELIVERY_ZONES,
      types: DELIVERY_TYPES,
    },
    paymentMethods: PAYMENT_METHODS,
    orderBump: {
      enabled: ORDER_BUMP.enabled && bumpOffers.length > 0,
      title: ORDER_BUMP.title,
      subtitle: ORDER_BUMP.subtitle,
      offers: bumpOffers,
    },
    pizzaSizes: PIZZA_SIZES,
    categories,
    _productIndex: productIndex,
    _bumpIndex: bumpIndex,
  };
}

let cache = null;

function getCatalog() {
  if (!cache) cache = buildCatalog();
  return cache;
}

/** Menyu o'zgarganda (admin panel / qayta yuklash) keshni tozalaydi. */
function invalidate() {
  cache = null;
}

/** Tashqariga (API javobiga) chiqadigan toza menyu. */
function getPublicMenu() {
  const catalog = getCatalog();
  const publicMenu = {};
  for (const key of Object.keys(catalog)) {
    if (key.startsWith('_')) continue;
    publicMenu[key] = catalog[key];
  }
  publicMenu.totalItems = catalog.categories.reduce((sum, category) => sum + category.items.length, 0);
  return publicMenu;
}

function findProduct(productId) {
  if (!productId) return null;
  return getCatalog()._productIndex.get(String(productId).trim()) || null;
}

/**
 * Mahsulot + o'lcham bo'yicha narxni SERVERDA hisoblaydi.
 * @returns {{ok: true, product, category, variant, unitPrice} | {ok: false, code, message}}
 */
function resolveUnitPrice(productId, sizeId) {
  const found = findProduct(productId);
  if (!found) {
    return { ok: false, code: 'PRODUCT_NOT_FOUND', message: `Mahsulot topilmadi: ${productId}` };
  }

  const item = found.item;
  const category = found.category;

  if (!item.isAvailable) {
    return { ok: false, code: 'PRODUCT_UNAVAILABLE', message: `"${item.name}" hozir mavjud emas` };
  }

  if (!item.hasSizes) {
    return { ok: true, product: item, category, variant: null, unitPrice: item.price };
  }

  const available = item.variants.map((v) => v.sizeId).join(', ');

  if (sizeId === undefined || sizeId === null || String(sizeId).trim() === '') {
    return {
      ok: false,
      code: 'SIZE_REQUIRED',
      message: `"${item.name}" uchun o'lcham tanlanishi shart (${available})`,
    };
  }

  const key = String(sizeId).trim().toLowerCase();
  let variant =
    item.variants.find((v) => v.sizeId.toLowerCase() === key) ||
    item.variants.find((v) => v.sizeLabel.toLowerCase() === key) ||
    item.variants.find((v) => String(v.shortLabel || '').toLowerCase() === key) ||
    null;

  // Raqam bilan kelsa: 1..4 (o'lcham tartibi) yoki 0..3 (indeks)
  if (!variant && /^\d+$/.test(key)) {
    const num = Number(key);
    const index = num >= 1 && num <= item.variants.length ? num - 1 : num;
    variant = item.variants[index] || null;
  }

  if (!variant) {
    return {
      ok: false,
      code: 'SIZE_NOT_FOUND',
      message: `"${item.name}" uchun "${sizeId}" o'lchami yo'q. Mavjud: ${available}`,
    };
  }

  return { ok: true, product: item, category, variant, unitPrice: variant.price };
}

function findBumpOffer(key) {
  if (!key) return null;
  return getCatalog()._bumpIndex.get(String(key).trim()) || null;
}

function getDeliveryZone(zoneId) {
  const zones = getCatalog().delivery.zones;
  if (!zoneId) return zones.find((zone) => zone.isDefault) || zones[0];
  const key = String(zoneId).trim().toLowerCase();
  return zones.find((zone) => zone.id.toLowerCase() === key || zone.name.toLowerCase() === key) || null;
}

function getPaymentMethod(methodId) {
  if (!methodId) return PAYMENT_METHODS.find((m) => m.isDefault) || PAYMENT_METHODS[0];
  const key = String(methodId).trim().toLowerCase();
  return PAYMENT_METHODS.find((m) => m.id.toLowerCase() === key) || null;
}

function getDeliveryType(typeId) {
  if (!typeId) return DELIVERY_TYPES.find((t) => t.isDefault) || DELIVERY_TYPES[0];
  const key = String(typeId).trim().toLowerCase();
  return DELIVERY_TYPES.find((t) => t.id.toLowerCase() === key) || null;
}

module.exports = {
  getPublicMenu,
  getCatalog,
  invalidate,
  findProduct,
  resolveUnitPrice,
  findBumpOffer,
  getDeliveryZone,
  getDeliveryType,
  getPaymentMethod,
  CURRENCY,
};
