'use strict';

const { env } = require('../config/env');
const { MENU_BUTTON_TEXT } = require('./messages');
const { nextActionButtons } = require('../lib/order-status');

const CALLBACK_PREFIX = 'mf';

/**
 * Mini App'ni ochadigan inline Web App tugmasi.
 * MINI_APP_URL noto'g'ri bo'lsa null qaytaradi (Telegram bunday tugmani qabul qilmaydi).
 */
function menuWebAppKeyboard() {
  if (!env.miniAppUrlIsValid) return null;
  return {
    inline_keyboard: [[{ text: MENU_BUTTON_TEXT, web_app: { url: env.miniAppUrl } }]],
  };
}

/** Chat pastidagi doimiy "Menyu" tugmasi (reply keyboard). */
function menuReplyKeyboard() {
  if (!env.miniAppUrlIsValid) return null;
  return {
    keyboard: [[{ text: MENU_BUTTON_TEXT, web_app: { url: env.miniAppUrl } }]],
    resize_keyboard: true,
    is_persistent: true,
  };
}

/** callback_data: "mf:s:MF-000123:PREPARING" (64 bayt limitiga mos) */
function buildStatusCallbackData(publicId, status) {
  return `${CALLBACK_PREFIX}:s:${publicId}:${status}`;
}

function parseCallbackData(data) {
  const parts = String(data || '').split(':');
  if (parts[0] !== CALLBACK_PREFIX) return null;
  if (parts[1] === 's' && parts.length >= 4) {
    return { action: 'status', orderId: parts[2], status: parts.slice(3).join(':') };
  }
  return { action: parts[1] || 'unknown' };
}

/**
 * Oshxona guruhidagi holat tugmalari.
 * Buyurtma yakuniy holatda bo'lsa (Yetkazildi / Bekor qilindi) — tugmalar olib tashlanadi.
 */
function kitchenStatusKeyboard(order) {
  const buttons = nextActionButtons(order.status).map((button) => ({
    text: button.label,
    callback_data: buildStatusCallbackData(order.publicId, button.status),
  }));

  if (buttons.length === 0) return { inline_keyboard: [] };

  const rows = [];
  // Bekor qilish — alohida qatorda, qolganlari ikkitalab.
  const cancel = buttons.filter((button) => button.callback_data.endsWith('CANCELLED'));
  const others = buttons.filter((button) => !button.callback_data.endsWith('CANCELLED'));

  for (let i = 0; i < others.length; i += 2) rows.push(others.slice(i, i + 2));
  if (cancel.length > 0) rows.push(cancel);

  return { inline_keyboard: rows };
}

module.exports = {
  CALLBACK_PREFIX,
  menuWebAppKeyboard,
  menuReplyKeyboard,
  kitchenStatusKeyboard,
  buildStatusCallbackData,
  parseCallbackData,
};
