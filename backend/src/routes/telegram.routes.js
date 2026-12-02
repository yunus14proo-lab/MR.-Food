'use strict';

const express = require('express');

const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');
const bot = require('../telegram/bot');
const api = require('../telegram/api');
const kitchen = require('../telegram/kitchen');
const { requireAdmin } = require('../middleware');

const log = createLogger('telegram:webhook');

const router = express.Router();

/**
 * POST <TELEGRAM_WEBHOOK_PATH>
 * Telegram update'lari. Telegram 200'ni tez kutadi — shuning uchun darhol
 * javob qaytaramiz va update'ni fon rejimida ishlaymiz.
 */
router.post('/', (req, res) => {
  const secret = req.get('x-telegram-bot-api-secret-token');

  if (env.telegram.webhookSecret && secret !== env.telegram.webhookSecret) {
    log.warn('Webhook so’rovi rad etildi: secret token mos kelmadi');
    return res.sendStatus(401);
  }

  res.sendStatus(200);

  const update = req.body;
  if (update && typeof update === 'object') {
    setImmediate(() => {
      bot.handleUpdate(update).catch((error) => log.error(`Update xatosi: ${error.message}`));
    });
  }

  return undefined;
});

/** GET /api/telegram/status — bot holati (admin). */
router.get('/status', requireAdmin, async (req, res) => {
  const status = bot.botStatus();
  const webhookInfo = env.telegram.hasBotToken ? await api.getWebhookInfo() : { ok: false };

  res.json({
    success: true,
    data: {
      ...status,
      kitchen: kitchen.kitchenAvailability(),
      webhookInfo: webhookInfo.ok
        ? {
            url: webhookInfo.result.url,
            pendingUpdateCount: webhookInfo.result.pending_update_count,
            lastErrorMessage: webhookInfo.result.last_error_message || null,
          }
        : null,
    },
  });
});

/**
 * POST /api/telegram/test — oshxona guruhiga test xabari (admin).
 * Guruh ulanmagan bo'lsa 200 bilan "skipped" qaytaradi.
 */
router.post('/test', requireAdmin, async (req, res) => {
  const availability = kitchen.kitchenAvailability();

  if (!availability.ready) {
    return res.json({
      success: true,
      data: { state: 'skipped', reason: availability.reason },
      message: 'Guruh hali ulanmagan — xabar yuborilmadi',
    });
  }

  const response = await api.sendMessage({
    chat_id: env.telegram.kitchenChatId,
    parse_mode: 'HTML',
    text: `✅ <b>${env.brand.name}</b> — test xabari. Oshxona guruhi muvaffaqiyatli ulandi!`,
    ...(env.telegram.kitchenThreadId ? { message_thread_id: env.telegram.kitchenThreadId } : {}),
  });

  return res.json({
    success: response.ok,
    data: { state: response.ok ? 'sent' : 'failed', reason: response.error || null },
  });
});

module.exports = router;
