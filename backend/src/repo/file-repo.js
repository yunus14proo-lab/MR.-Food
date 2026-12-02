'use strict';

/**
 * DATABASE_URL bo'lmaganda ishlatiladigan zaxira saqlovchi (JSON fayl).
 * Maqsad: lokal ishlab chiqish va "server qulamasin" talabi.
 * Production uchun PostgreSQL + Prisma driver ishlatiladi.
 */

const fs = require('fs');
const path = require('path');

const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');
const { buildPublicId } = require('../utils/format');
const { STATUS } = require('../lib/order-status');
const { serializeOrder } = require('./serialize');

const log = createLogger('repo:file');

const FILE_NAME = 'orders.json';

const state = {
  filePath: path.join(env.database.dataDir, FILE_NAME),
  ready: false,
  seq: 0,
  itemSeq: 0,
  orders: [],
  writeQueue: Promise.resolve(),
};

function load() {
  try {
    fs.mkdirSync(env.database.dataDir, { recursive: true });
    if (fs.existsSync(state.filePath)) {
      const parsed = JSON.parse(fs.readFileSync(state.filePath, 'utf8'));
      state.orders = Array.isArray(parsed.orders) ? parsed.orders : [];
      state.seq = Number(parsed.seq) || state.orders.length;
      state.itemSeq = Number(parsed.itemSeq) || 0;
    }
  } catch (error) {
    log.error('Saqlangan buyurtmalarni o’qib bo’lmadi, bo’sh holatdan boshlanadi', error.message);
    state.orders = [];
  }
}

function persist() {
  // Ketma-ket yozish (race condition bo'lmasligi uchun)
  state.writeQueue = state.writeQueue.then(() =>
    fs.promises
      .writeFile(
        `${state.filePath}.tmp`,
        JSON.stringify({ seq: state.seq, itemSeq: state.itemSeq, orders: state.orders }, null, 2),
        'utf8'
      )
      .then(() => fs.promises.rename(`${state.filePath}.tmp`, state.filePath))
      .catch((error) => log.error('Faylga yozish xatosi', error.message))
  );
  return state.writeQueue;
}

async function init() {
  load();
  state.ready = true;
  log.warn(
    `DATABASE_URL yo'q — buyurtmalar JSON faylga saqlanadi: ${state.filePath} (faqat ishlab chiqish uchun)`
  );
  return { driver: 'file', path: state.filePath, orders: state.orders.length };
}

function matchOrder(row, key) {
  const asString = String(key).trim();
  const asNumber = Number.parseInt(asString, 10);
  return (
    row.publicId === asString ||
    row.publicId.toUpperCase() === asString.toUpperCase() ||
    (Number.isFinite(asNumber) && row.id === asNumber)
  );
}

async function createOrder(data) {
  state.seq += 1;
  const now = new Date().toISOString();

  const row = {
    id: state.seq,
    publicId: data.publicId || buildPublicId(state.seq),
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
    kitchenChatId: null,
    kitchenMessageId: null,
    source: data.source || 'mini-app',
    clientIp: data.clientIp || null,
    createdAt: now,
    updatedAt: now,
    items: (data.items || []).map((item) => {
      state.itemSeq += 1;
      return { id: state.itemSeq, ...item };
    }),
    statusLogs: [{ status: STATUS.NEW, fromStatus: null, source: 'system', changedBy: null, note: null, createdAt: now }],
  };

  state.orders.push(row);
  await persist();
  return serializeOrder(row);
}

async function findOrder(key) {
  const row = state.orders.find((order) => matchOrder(order, key));
  return serializeOrder(row);
}

async function listOrders({ status, limit = 50, offset = 0 } = {}) {
  let rows = [...state.orders].sort((a, b) => b.id - a.id);
  if (status) rows = rows.filter((row) => row.status === status);
  const total = rows.length;
  return {
    items: rows.slice(offset, offset + limit).map(serializeOrder),
    total,
    limit,
    offset,
  };
}

async function updateStatus(key, { status, fromStatus, source = 'api', changedBy = null, note = null }) {
  const row = state.orders.find((order) => matchOrder(order, key));
  if (!row) return null;
  const now = new Date().toISOString();
  row.status = status;
  row.updatedAt = now;
  row.statusLogs.push({ status, fromStatus: fromStatus || null, source, changedBy, note, createdAt: now });
  await persist();
  return serializeOrder(row);
}

async function setKitchenMessage(key, { chatId, messageId }) {
  const row = state.orders.find((order) => matchOrder(order, key));
  if (!row) return null;
  row.kitchenChatId = chatId ? String(chatId) : null;
  row.kitchenMessageId = messageId || null;
  row.updatedAt = new Date().toISOString();
  await persist();
  return serializeOrder(row);
}

async function health() {
  return { ok: state.ready, driver: 'file', path: state.filePath, orders: state.orders.length };
}

async function disconnect() {
  await state.writeQueue;
}

module.exports = {
  driver: 'file',
  init,
  createOrder,
  findOrder,
  listOrders,
  updateStatus,
  setKitchenMessage,
  health,
  disconnect,
};
