'use strict';

/**
 * Oshxona guruhi bilan ishlash.
 *
 * MUHIM: bu moduldagi hech bir funksiya XATOLIK TASHLAMAYDI.
 * MR_FOOD_KITCHEN_CHAT_ID yoki TELEGRAM_BOT_TOKEN bo'lmasa —
 * buyurtma bazada qoladi, API muvaffaqiyatli javob beradi,
 * guruhga yuborish esa "skipped" holatida log qilinadi.
 */

const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');
const api = require('./api');
const { buildKitchenReceipt, buildCustomerStatusMessage } = require('./messages');
const { kitchenStatusKeyboard } = require('./keyboards');
const repo = require('../repo');

const log = createLogger('telegram:kitchen');

const DELIVERY_STATE = {
  SENT: 'sent',
  SKIPPED: 'skipped',
  FAILED: 'failed',
  UPDATED: 'updated',
};

/** Guruhga yuborish mumkinmi? */
function kitchenAvailability() {
  if (!env.telegram.hasBotToken) {
    return { ready: false, reason: 'TELEGRAM_BOT_TOKEN hali sozlanmagan' };
  }
  if (!env.telegram.hasKitchenChat) {
    return { ready: false, reason: 'MR_FOOD_KITCHEN_CHAT_ID hali sozlanmagan (guruh ulanmagan)' };
  }
  return { ready: true, reason: null };
}

function baseMessagePayload() {
  const payload = {
    chat_id: env.telegram.kitchenChatId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (env.telegram.kitchenThreadId) payload.message_thread_id = env.telegram.kitchenThreadId;
  return payload;
}

/**
 * Yangi buyurtmani oshxona guruhiga yuboradi.
 * @returns {Promise<{state: string, reason?: string, messageId?: number, order?: object}>}
 */
async function sendOrderToKitchen(order) {
  const availability = kitchenAvailability();

  if (!availability.ready) {
    log.warn(
      `Buyurtma ${order.publicId} guruhga YUBORILMADI (pending): ${availability.reason}. ` +
        'Buyurtma bazada saqlandi.'
    );
    return { state: DELIVERY_STATE.SKIPPED, reason: availability.reason };
  }

  const response = await api.sendMessage({
    ...baseMessagePayload(),
    text: buildKitchenReceipt(order),
    reply_markup: kitchenStatusKeyboard(order),
  });

  if (!response.ok) {
    log.error(`Buyurtma ${order.publicId} guruhga yuborilmadi: ${response.error}`);
    return { state: DELIVERY_STATE.FAILED, reason: response.error };
  }

  const messageId = response.result.message_id;
  const chatId = response.result.chat?.id ?? env.telegram.kitchenChatId;

  let updated = null;
  try {
    updated = await repo.setKitchenMessage(order.publicId, { chatId, messageId });
  } catch (error) {
    log.error(`Guruh xabari ID saqlanmadi (${order.publicId}): ${error.message}`);
  }

  log.info(`Buyurtma ${order.publicId} oshxona guruhiga yuborildi (message_id: ${messageId})`);
  return { state: DELIVERY_STATE.SENT, messageId, order: updated || order };
}

/** Holat o'zgargach guruhdagi xabarni (chek + tugmalar) yangilaydi. */
async function refreshKitchenMessage(order) {
  if (!env.telegram.hasBotToken) return { state: DELIVERY_STATE.SKIPPED, reason: 'Bot token yo’q' };

  const chatId = order.telegram.kitchenChatId || env.telegram.kitchenChatId;
  const messageId = order.telegram.kitchenMessageId;

  if (!chatId || !messageId) {
    return { state: DELIVERY_STATE.SKIPPED, reason: 'Guruhdagi xabar topilmadi' };
  }

  const response = await api.editMessageText({
    chat_id: chatId,
    message_id: messageId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: buildKitchenReceipt(order),
    reply_markup: kitchenStatusKeyboard(order),
  });

  if (!response.ok) {
    // "message is not modified" — xato emas
    if (/not modified/i.test(response.error || '')) return { state: DELIVERY_STATE.UPDATED };
    log.warn(`Guruh xabarini yangilash muvaffaqiyatsiz (${order.publicId}): ${response.error}`);
    return { state: DELIVERY_STATE.FAILED, reason: response.error };
  }

  return { state: DELIVERY_STATE.UPDATED };
}

/** Mijozga (Telegram foydalanuvchisiga) xabar yuboradi — bo'lmasa jim o'tadi. */
async function notifyCustomer(order, text) {
  if (!env.telegram.hasBotToken || !order.telegram.userId) {
    return { state: DELIVERY_STATE.SKIPPED };
  }

  const response = await api.sendMessage({
    chat_id: order.telegram.userId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text: text || buildCustomerStatusMessage(order),
  });

  if (!response.ok) {
    log.debug(`Mijozga xabar yuborilmadi (${order.publicId}): ${response.error}`);
    return { state: DELIVERY_STATE.FAILED, reason: response.error };
  }
  return { state: DELIVERY_STATE.SENT };
}

module.exports = {
  DELIVERY_STATE,
  kitchenAvailability,
  sendOrderToKitchen,
  refreshKitchenMessage,
  notifyCustomer,
};
