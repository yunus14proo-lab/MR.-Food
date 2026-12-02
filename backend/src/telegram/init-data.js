'use strict';

/**
 * Telegram WebApp initData imzosini tekshirish.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */

const crypto = require('crypto');

const { env } = require('../config/env');

const MAX_AGE_SECONDS = 24 * 60 * 60; // 24 soat

/**
 * @param {string} initData - window.Telegram.WebApp.initData
 * @returns {{ok: boolean, user?: object, reason?: string, authDate?: number}}
 */
function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') {
    return { ok: false, reason: 'initData yuborilmadi' };
  }
  if (!env.telegram.hasBotToken) {
    return { ok: false, reason: 'TELEGRAM_BOT_TOKEN sozlanmagan' };
  }

  let params;
  try {
    params = new URLSearchParams(initData);
  } catch {
    return { ok: false, reason: 'initData formati buzilgan' };
  }

  const hash = params.get('hash');
  if (!hash) return { ok: false, reason: 'initData ichida hash yo’q' };

  params.delete('hash');
  const dataCheckString = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(env.telegram.botToken).digest();
  const computed = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: 'initData imzosi mos kelmadi' };
  }

  const authDate = Number(params.get('auth_date')) || 0;
  if (authDate && Date.now() / 1000 - authDate > MAX_AGE_SECONDS) {
    return { ok: false, reason: 'initData muddati o’tgan' };
  }

  let user = null;
  try {
    const raw = params.get('user');
    if (raw) user = JSON.parse(raw);
  } catch {
    user = null;
  }

  return { ok: true, user, authDate };
}

/** initData yoki ochiq yuborilgan ma'lumotdan Telegram foydalanuvchisini aniqlaydi. */
function resolveTelegramUser(body) {
  const verification = verifyInitData(body?.initData || body?.telegramInitData || '');

  if (verification.ok && verification.user) {
    const user = verification.user;
    return {
      verified: true,
      userId: user.id ? String(user.id) : null,
      username: user.username || null,
      name: [user.first_name, user.last_name].filter(Boolean).join(' ') || null,
      reason: null,
    };
  }

  // Imzolanmagan (ishonchsiz) ma'lumot — faqat ma'lumot uchun saqlanadi.
  const fallback = body?.telegramUser || body?.user || {};
  const userId = fallback.id || body?.telegramUserId || body?.telegramId;

  return {
    verified: false,
    userId: userId ? String(userId) : null,
    username: fallback.username || body?.telegramUsername || null,
    name:
      [fallback.first_name, fallback.last_name].filter(Boolean).join(' ') ||
      fallback.name ||
      null,
    reason: verification.reason,
  };
}

module.exports = { verifyInitData, resolveTelegramUser };
