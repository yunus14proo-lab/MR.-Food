'use strict';

/** PostgreSQL + Prisma driver (asosiy / production). */

const crypto = require('crypto');

const { createLogger } = require('../utils/logger');
const { buildPublicId } = require('../utils/format');
const { STATUS } = require('../lib/order-status');
const { serializeOrder } = require('./serialize');

const log = createLogger('repo:prisma');

const INCLUDE = {
  items: { orderBy: { id: 'asc' } },
  statusLogs: { orderBy: { id: 'asc' } },
};

let prisma = null;

async function init() {
  // require() shu yerda — @prisma/client generatsiya qilinmagan bo'lsa,
  // butun server qulab tushmasligi uchun.
  const { PrismaClient } = require('@prisma/client');
  prisma = new PrismaClient({ log: ['warn', 'error'] });
  await prisma.$connect();
  const count = await prisma.order.count();
  log.info(`PostgreSQL ulandi (buyurtmalar: ${count})`);
  return { driver: 'prisma', orders: count };
}

function whereKey(key) {
  const asString = String(key).trim();
  const asNumber = Number.parseInt(asString, 10);
  return Number.isFinite(asNumber) && String(asNumber) === asString
    ? { id: asNumber }
    : { publicId: asString.toUpperCase() };
}

async function createOrder(data) {
  const tempPublicId = `MF-TMP-${crypto.randomBytes(6).toString('hex')}`;

  const created = await prisma.order.create({
    data: {
      publicId: tempPublicId,
      status: STATUS.NEW,
      customerName: data.customerName,
      phone: data.phone,
      address: data.address || null,
      landmark: data.landmark || null,
      comment: data.comment || null,
      deliveryType: data.deliveryType,
      deliveryZoneId: data.deliveryZoneId,
      deliveryZone: data.deliveryZone,
      deliveryFee: data.deliveryFee,
      paymentMethod: data.paymentMethod,
      itemsTotal: data.itemsTotal,
      bumpTotal: data.bumpTotal || 0,
      total: data.total,
      telegramUserId: data.telegramUserId || null,
      telegramUsername: data.telegramUsername || null,
      telegramName: data.telegramName || null,
      source: data.source || 'mini-app',
      clientIp: data.clientIp || null,
      items: { create: (data.items || []).map((item) => ({ ...item })) },
      statusLogs: { create: [{ status: STATUS.NEW, source: 'system' }] },
    },
  });

  // Ommaviy raqam id asosida: MF-000123
  const row = await prisma.order.update({
    where: { id: created.id },
    data: { publicId: buildPublicId(created.id) },
    include: INCLUDE,
  });

  return serializeOrder(row);
}

async function findOrder(key) {
  const row = await prisma.order.findUnique({ where: whereKey(key), include: INCLUDE });
  return serializeOrder(row);
}

async function listOrders({ status, limit = 50, offset = 0 } = {}) {
  const where = status ? { status } : {};
  const [rows, total] = await Promise.all([
    prisma.order.findMany({ where, include: INCLUDE, orderBy: { id: 'desc' }, take: limit, skip: offset }),
    prisma.order.count({ where }),
  ]);
  return { items: rows.map(serializeOrder), total, limit, offset };
}

async function updateStatus(key, { status, fromStatus, source = 'api', changedBy = null, note = null }) {
  const existing = await prisma.order.findUnique({ where: whereKey(key), select: { id: true } });
  if (!existing) return null;

  const row = await prisma.order.update({
    where: { id: existing.id },
    data: {
      status,
      statusLogs: { create: [{ status, fromStatus: fromStatus || null, source, changedBy, note }] },
    },
    include: INCLUDE,
  });

  return serializeOrder(row);
}

async function setKitchenMessage(key, { chatId, messageId }) {
  const existing = await prisma.order.findUnique({ where: whereKey(key), select: { id: true } });
  if (!existing) return null;
  const row = await prisma.order.update({
    where: { id: existing.id },
    data: { kitchenChatId: chatId ? String(chatId) : null, kitchenMessageId: messageId || null },
    include: INCLUDE,
  });
  return serializeOrder(row);
}

async function health() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true, driver: 'prisma' };
  } catch (error) {
    return { ok: false, driver: 'prisma', error: error.message };
  }
}

async function disconnect() {
  if (prisma) await prisma.$disconnect();
}

/** Menyu repozitoriysi uchun ulanishni qayta ishlatish (yangi ulanish ochmaslik). */
function client() {
  return prisma;
}

module.exports = {
  driver: 'prisma',
  init,
  client,
  createOrder,
  findOrder,
  listOrders,
  updateStatus,
  setKitchenMessage,
  health,
  disconnect,
};
