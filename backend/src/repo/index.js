'use strict';

/**
 * Saqlash qatlami (repository) tanlovi:
 *   DATABASE_URL bor  -> PostgreSQL + Prisma
 *   DATABASE_URL yo'q -> JSON fayl (zaxira, faqat dev)
 *
 * Prisma ulanishi muvaffaqiyatsiz bo'lsa ham server ishdan chiqmaydi:
 * zaxira saqlovchiga o'tadi va buyurtmalar yo'qolmaydi.
 */

const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');

const log = createLogger('repo');

let active = null;
let info = { driver: 'none', ready: false };

async function initRepo() {
  if (active) return info;

  if (env.database.hasUrl) {
    try {
      const prismaRepo = require('./prisma-repo');
      const result = await prismaRepo.init();
      active = prismaRepo;
      info = { ...result, ready: true, fallback: false };
      return info;
    } catch (error) {
      log.error(`Prisma/PostgreSQL ulanmadi: ${error.message}`);
      log.warn('Zaxira (JSON fayl) saqlovchisiga o’tilmoqda — server ishlashda davom etadi');
    }
  }

  const fileRepo = require('./file-repo');
  const result = await fileRepo.init();
  active = fileRepo;
  info = { ...result, ready: true, fallback: env.database.hasUrl };
  return info;
}

function repo() {
  if (!active) throw new Error('Saqlash qatlami hali ishga tushmagan (initRepo chaqirilmagan)');
  return active;
}

function repoInfo() {
  return info;
}

module.exports = {
  initRepo,
  repoInfo,
  get driver() {
    return info.driver;
  },
  createOrder: (...args) => repo().createOrder(...args),
  findOrder: (...args) => repo().findOrder(...args),
  listOrders: (...args) => repo().listOrders(...args),
  updateStatus: (...args) => repo().updateStatus(...args),
  setKitchenMessage: (...args) => repo().setKitchenMessage(...args),
  health: () => (active ? active.health() : Promise.resolve({ ok: false, driver: 'none' })),
  disconnect: () => (active ? active.disconnect() : Promise.resolve()),
};
