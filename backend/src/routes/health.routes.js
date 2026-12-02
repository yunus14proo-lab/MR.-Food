'use strict';

const express = require('express');

const { env } = require('../config/env');
const repo = require('../repo');
const bot = require('../telegram/bot');
const kitchen = require('../telegram/kitchen');
const menuService = require('../lib/menu-service');

const router = express.Router();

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
    },
    menu: { categories: menu.categories.length, items: menu.totalItems },
    delivery: { fee: menu.delivery.fee, note: menu.delivery.freeDeliveryNote },
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
