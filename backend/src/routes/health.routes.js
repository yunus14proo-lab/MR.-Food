'use strict';

const fs = require('fs');

const express = require('express');

const { env } = require('../config/env');
const repo = require('../repo');
const bot = require('../telegram/bot');
const kitchen = require('../telegram/kitchen');
const menuService = require('../lib/menu-service');

const router = express.Router();

/**
 * Mini App build qadami nima bilan tugaganini o'qiydi.
 * Fayl umuman bo'lmasa — build qadami ishga tushmagan (buildCommand eskimi?).
 */
function readMiniAppBuildStatus() {
  try {
    return JSON.parse(fs.readFileSync(env.miniApp.statusFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return { ok: false, reason: 'build qadami ishga tushmagan' };
    return { ok: false, reason: `holat fayli o'qilmadi: ${error.message}` };
  }
}

/** GET /health (va /api/health) — Render health check uchun. */
router.get('/', async (req, res) => {
  const db = await repo.health().catch((error) => ({ ok: false, error: error.message }));
  const menu = menuService.getPublicMenu();

  res.json({
    success: true,
    status: 'ok',
    brand: env.brand.name,
    uptimeSeconds: Math.round(process.uptime()),
    env: env.nodeEnv,
    database: db,
    telegram: {
      ...bot.botStatus(),
      kitchen: kitchen.kitchenAvailability(),
    },
    miniApp: {
      bundled: env.miniApp.bundled,
      url: env.miniAppUrl,
      urlSource: env.miniAppUrlSource,
      urlIsValid: env.miniAppUrlIsValid,
      // Build qadami natijasi — deploy logini qo'lda o'qish shart bo'lmasin
      build: readMiniAppBuildStatus(),
    },
    menu: { categories: menu.categories.length, items: menu.totalItems },
    delivery: { fee: menu.delivery.fee, note: menu.delivery.freeDeliveryNote },
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
