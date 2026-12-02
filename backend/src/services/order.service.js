'use strict';

/**
 * Buyurtma logikasi:
 *  1) Frontend yuborgan savatchani TEKSHIRADI
 *  2) Narxlarni SERVERDAGI menyu bo'yicha qayta hisoblaydi (mijoz narxga ta'sir qila olmaydi)
 *  3) Bazaga saqlaydi (status: NEW)
 *  4) Oshxona guruhiga yuboradi — guruh ulanmagan bo'lsa ham xatolik bermaydi
 */

const menuService = require('../lib/menu-service');
const repo = require('../repo');
const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');
const { cleanText, normalizePhone, isValidPhone } = require('../utils/format');
const { STATUS, normalizeStatus, canTransition, STATUS_META } = require('../lib/order-status');
const kitchen = require('../telegram/kitchen');
const { resolveTelegramUser } = require('../telegram/init-data');
const { buildCustomerConfirmation, buildCustomerStatusMessage } = require('../telegram/messages');

const log = createLogger('orders');

const MAX_ITEMS = 50;
const MAX_QUANTITY = 30;

class ValidationError extends Error {
  constructor(message, { code = 'VALIDATION_ERROR', details = [] } = {}) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.code = code;
    this.details = details;
  }
}

class NotFoundError extends Error {
  constructor(message = 'Topilmadi') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
    this.code = 'NOT_FOUND';
  }
}

class ConflictError extends Error {
  constructor(message, code = 'CONFLICT') {
    super(message);
    this.name = 'ConflictError';
    this.statusCode = 409;
    this.code = code;
  }
}

function firstDefined(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).trim() !== '') return value;
  }
  return undefined;
}

function toQuantity(value, { max = MAX_QUANTITY } = {}) {
  const n = Number.parseInt(String(firstDefined(value, 1)), 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, max);
}

/** Savatcha qatorlarini tekshirib, server narxlari bilan hisoblaydi. */
function buildItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ValidationError('Savatcha bo’sh — kamida bitta mahsulot tanlang', { code: 'EMPTY_CART' });
  }
  if (rawItems.length > MAX_ITEMS) {
    throw new ValidationError(`Savatchada juda ko’p qator (maksimum ${MAX_ITEMS})`, { code: 'CART_TOO_LARGE' });
  }

  const errors = [];
  const items = [];

  rawItems.forEach((raw, index) => {
    const productId = firstDefined(raw?.productId, raw?.id, raw?.slug, raw?.product);
    const sizeId = firstDefined(raw?.sizeId, raw?.size, raw?.variantId, raw?.variant);
    const quantity = toQuantity(firstDefined(raw?.quantity, raw?.qty, raw?.count));

    if (!productId) {
      errors.push({ index, code: 'PRODUCT_ID_REQUIRED', message: `#${index + 1}-qatorda productId yo’q` });
      return;
    }

    const resolved = menuService.resolveUnitPrice(productId, sizeId);
    if (!resolved.ok) {
      errors.push({ index, code: resolved.code, message: resolved.message, productId });
      return;
    }

    items.push({
      productId: resolved.product.id,
      name: resolved.product.name,
      categoryId: resolved.product.categoryId,
      categoryName: resolved.product.categoryName,
      sizeId: resolved.variant ? resolved.variant.sizeId : null,
      sizeLabel: resolved.variant ? resolved.variant.sizeLabel : null,
      unitPrice: resolved.unitPrice,
      quantity,
      lineTotal: resolved.unitPrice * quantity,
      isBump: false,
      bumpOfferId: null,
    });
  });

  if (errors.length > 0) {
    throw new ValidationError('Savatchada noto’g’ri mahsulotlar bor', {
      code: 'INVALID_CART_ITEMS',
      details: errors,
    });
  }

  return items;
}

/**
 * Order Bump tanlovini qabul qiladi:
 *   orderBump: true
 *   orderBump: "bump-kartoshka-fri" | "kartoshka-fri"
 *   orderBump: { offerId, quantity } | { productId, quantity }
 *   orderBumps: [ ... ]  (massiv)
 */
function buildBumpItems(body) {
  const menu = menuService.getPublicMenu();
  const raw = firstDefined(body?.orderBump, body?.orderBumps, body?.bump, body?.upsell);
  if (raw === undefined) return [];
  if (raw === false || raw === 'false' || raw === 0) return [];

  if (!menu.orderBump.enabled) {
    throw new ValidationError('Order Bump hozir mavjud emas', { code: 'BUMP_DISABLED' });
  }

  const entries = Array.isArray(raw) ? raw : [raw];
  const items = [];

  for (const entry of entries) {
    let offer = null;
    let quantity = 1;

    if (entry === true || entry === 'true' || entry === 1) {
      offer = menu.orderBump.offers[0];
    } else if (typeof entry === 'string' || typeof entry === 'number') {
      offer = menuService.findBumpOffer(entry);
    } else if (entry && typeof entry === 'object') {
      if (entry.accepted === false || entry.selected === false) continue;
      offer = menuService.findBumpOffer(firstDefined(entry.offerId, entry.id, entry.productId));
      quantity = toQuantity(firstDefined(entry.quantity, entry.qty), { max: 10 });
    }

    if (!offer) {
      throw new ValidationError('Order Bump tanlovi topilmadi', { code: 'BUMP_NOT_FOUND' });
    }

    quantity = Math.min(quantity, offer.maxQuantity || 1);

    items.push({
      productId: offer.productId,
      name: offer.productName,
      categoryId: menuService.findProduct(offer.productId).category.id,
      categoryName: menuService.findProduct(offer.productId).category.name,
      sizeId: null,
      sizeLabel: null,
      unitPrice: offer.bumpPrice,
      quantity,
      lineTotal: offer.bumpPrice * quantity,
      isBump: true,
      bumpOfferId: offer.id,
    });
  }

  return items;
}

/** Mijoz ma'lumotlari + yetkazib berish. */
function buildCustomer(body) {
  const customer = body?.customer || body?.client || {};
  const errors = [];

  const name = cleanText(firstDefined(customer.name, customer.fullName, body?.name, body?.customerName), 120);
  const phoneRaw = firstDefined(customer.phone, customer.phoneNumber, body?.phone, body?.customerPhone);
  const phone = normalizePhone(phoneRaw);

  if (!name || name.length < 2) {
    errors.push({ field: 'customer.name', code: 'NAME_REQUIRED', message: 'Ismingizni kiriting' });
  }
  if (!phoneRaw || !isValidPhone(phoneRaw)) {
    errors.push({ field: 'customer.phone', code: 'PHONE_INVALID', message: 'To’g’ri telefon raqam kiriting' });
  }

  const deliveryType = menuService.getDeliveryType(firstDefined(customer.deliveryType, body?.deliveryType));
  if (!deliveryType) {
    errors.push({ field: 'deliveryType', code: 'DELIVERY_TYPE_INVALID', message: 'Yetkazib berish turi noto’g’ri' });
  }

  const address = cleanText(firstDefined(customer.address, body?.address), 300);
  if (deliveryType && deliveryType.id === 'delivery' && !address) {
    errors.push({ field: 'customer.address', code: 'ADDRESS_REQUIRED', message: 'Yetkazib berish manzilini kiriting' });
  }

  const zone = menuService.getDeliveryZone(
    firstDefined(customer.deliveryZoneId, customer.zone, body?.deliveryZoneId, body?.zone)
  );
  if (!zone) {
    errors.push({ field: 'deliveryZoneId', code: 'ZONE_INVALID', message: 'Yetkazib berish hududi noto’g’ri' });
  }

  const paymentMethod = menuService.getPaymentMethod(firstDefined(customer.paymentMethod, body?.paymentMethod));
  if (!paymentMethod) {
    errors.push({ field: 'paymentMethod', code: 'PAYMENT_INVALID', message: 'To’lov usuli noto’g’ri' });
  }

  if (errors.length > 0) {
    throw new ValidationError('Mijoz ma’lumotlari to’liq emas', { code: 'INVALID_CUSTOMER', details: errors });
  }

  return {
    customerName: name,
    phone,
    address: address || null,
    landmark: cleanText(firstDefined(customer.landmark, body?.landmark), 200) || null,
    comment: cleanText(firstDefined(customer.comment, customer.note, body?.comment, body?.note), 500) || null,
    deliveryType: deliveryType.id,
    deliveryZoneId: zone.id,
    deliveryZone: zone.name,
    // Narx buyurtma summasiga bog'liq — createOrder'da hisoblanadi
    deliveryFee: 0,
    paymentMethod: paymentMethod.id,
  };
}

/** POST /api/orders asosiy oqimi. */
async function createOrder(body, context = {}) {
  const items = buildItems(body?.items || body?.cart || body?.products);
  const bumpItems = buildBumpItems(body);
  const customer = buildCustomer(body);

  const itemsTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const bumpTotal = bumpItems.reduce((sum, item) => sum + item.lineTotal, 0);

  // Yetkazib berish narxi SERVERDA hisoblanadi (mijoz yuborgan qiymat emas):
  // summa chegaradan kam bo'lsa fee, aks holda bepul. Olib ketish — doimo 0.
  const goodsTotal = itemsTotal + bumpTotal;
  customer.deliveryFee = menuService.calcDeliveryFee(goodsTotal, customer.deliveryType);

  const total = goodsTotal + customer.deliveryFee;

  if (env.delivery.minOrderAmount > 0 && itemsTotal + bumpTotal < env.delivery.minOrderAmount) {
    throw new ValidationError(
      `Minimal buyurtma summasi ${env.delivery.minOrderAmount} ${menuService.CURRENCY}`,
      { code: 'MIN_ORDER_AMOUNT' }
    );
  }

  // Telegram foydalanuvchisi (initData imzolangan bo'lsa — ishonchli)
  const telegramUser = resolveTelegramUser(body);
  if (env.telegram.requireInitData && !telegramUser.verified) {
    throw new ValidationError(
      `Telegram tekshiruvi o’tmadi: ${telegramUser.reason || 'initData yo’q'}`,
      { code: 'INIT_DATA_REQUIRED' }
    );
  }

  // Mijoz yuborgan summa serverdagi summadan farq qilsa — ogohlantirish (server summasi hal qiluvchi)
  const clientTotal = Number(firstDefined(body?.total, body?.totalAmount, body?.finalTotal));
  const warnings = [];
  if (Number.isFinite(clientTotal) && clientTotal !== total) {
    warnings.push({
      code: 'TOTAL_MISMATCH',
      message: 'Yakuniy summa server menyusi asosida qayta hisoblandi',
      clientTotal,
      serverTotal: total,
    });
    log.warn(`Summa mos emas: mijoz ${clientTotal}, server ${total}`);
  }

  const order = await repo.createOrder({
    ...customer,
    itemsTotal,
    bumpTotal,
    total,
    items: [...items, ...bumpItems],
    telegramUserId: telegramUser.userId,
    telegramUsername: telegramUser.username,
    telegramName: telegramUser.name,
    source: cleanText(firstDefined(body?.source, context.source, 'mini-app'), 40),
    clientIp: context.clientIp || null,
  });

  log.info(`Yangi buyurtma ${order.publicId} — ${order.totals.total} ${menuService.CURRENCY}`);

  // Guruhga yuborish — hech qanday holatda API javobini buzmaydi
  let delivery = { state: kitchen.DELIVERY_STATE.SKIPPED, reason: 'Yuborilmadi' };
  try {
    delivery = await kitchen.sendOrderToKitchen(order);
  } catch (error) {
    log.error(`Guruhga yuborishda kutilmagan xato (${order.publicId}): ${error.message}`);
    delivery = { state: kitchen.DELIVERY_STATE.FAILED, reason: error.message };
  }

  // Mijozga tasdiq (iloji bo'lsa)
  try {
    await kitchen.notifyCustomer(order, buildCustomerConfirmation(order));
  } catch (error) {
    log.debug(`Mijozga tasdiq yuborilmadi: ${error.message}`);
  }

  const finalOrder = delivery.order || order;

  return {
    order: finalOrder,
    warnings,
    notification: {
      kitchen: delivery.state,
      reason: delivery.reason || null,
      pending: delivery.state !== kitchen.DELIVERY_STATE.SENT,
    },
  };
}

/** PATCH /api/orders/:id/status va Telegram callback uchun umumiy logika. */
async function updateOrderStatus(orderKey, statusInput, { source = 'api', changedBy = null, note = null } = {}) {
  const status = normalizeStatus(statusInput);
  if (!status) {
    throw new ValidationError(`Noto’g’ri holat: ${statusInput}`, { code: 'INVALID_STATUS' });
  }

  const current = await repo.findOrder(orderKey);
  if (!current) throw new NotFoundError(`Buyurtma topilmadi: ${orderKey}`);

  const check = canTransition(current.status, status);
  if (!check.ok) throw new ConflictError(check.message, check.code);

  const updated = await repo.updateStatus(orderKey, {
    status,
    fromStatus: current.status,
    source,
    changedBy,
    note,
  });

  log.info(`Buyurtma ${updated.publicId}: ${current.status} -> ${status} (${source})`);

  // Guruhdagi chekni yangilash + mijozga xabar
  try {
    await kitchen.refreshKitchenMessage(updated);
  } catch (error) {
    log.warn(`Guruh xabari yangilanmadi: ${error.message}`);
  }

  try {
    await kitchen.notifyCustomer(updated, buildCustomerStatusMessage(updated));
  } catch (error) {
    log.debug(`Mijozga xabar yuborilmadi: ${error.message}`);
  }

  return { order: updated, previousStatus: current.status, statusLabel: STATUS_META[status].label };
}

async function getOrder(orderKey) {
  const order = await repo.findOrder(orderKey);
  if (!order) throw new NotFoundError(`Buyurtma topilmadi: ${orderKey}`);
  return order;
}

async function listOrders({ status, limit, offset } = {}) {
  const normalized = status ? normalizeStatus(status) : null;
  if (status && !normalized) {
    throw new ValidationError(`Noto’g’ri holat: ${status}`, { code: 'INVALID_STATUS' });
  }
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 50, 1), 200);
  const safeOffset = Math.max(Number.parseInt(offset, 10) || 0, 0);
  return repo.listOrders({ status: normalized, limit: safeLimit, offset: safeOffset });
}

module.exports = {
  createOrder,
  updateOrderStatus,
  getOrder,
  listOrders,
  ValidationError,
  NotFoundError,
  ConflictError,
  STATUS,
};
