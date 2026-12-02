'use strict';

/**
 * Telegram bot: /start handleri, holat tugmalari (callback_query) va
 * webhook/polling rejimlarini avtomatik boshqarish.
 *
 * BOT_MODE:
 *   auto    -> WEBHOOK_URL / RENDER_EXTERNAL_URL bo'lsa webhook, bo'lmasa polling
 *   webhook -> Render (production)
 *   polling -> lokal
 *   off     -> bot o'chirilgan (REST API baribir ishlaydi)
 */

const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');
const api = require('./api');
const {
  START_MESSAGE,
  START_MESSAGE_NO_BUTTON,
  HELP_MESSAGE,
  MENU_BUTTON_TEXT,
} = require('./messages');
const { menuWebAppKeyboard, menuReplyKeyboard, parseCallbackData } = require('./keyboards');
const { STATUS_META } = require('../lib/order-status');

const log = createLogger('telegram:bot');

const state = {
  mode: 'off',
  started: false,
  me: null,
  polling: { active: false, offset: 0, stopping: false, timer: null, failures: 0 },
  processedCallbacks: new Set(),
  // Diagnostika: webhook o'rnatilmasa sabab /health da ko'rinadi
  lastWebhookError: null,
};

// ---------------------------------------------------------------------------
// Xabar handlerlari
// ---------------------------------------------------------------------------

/** /start — o'zbek tilidagi kutib olish xabari + Mini App tugmasi. */
async function handleStart(message) {
  const chatId = message.chat.id;
  const keyboard = menuWebAppKeyboard();

  const response = await api.sendMessage({
    chat_id: chatId,
    text: keyboard ? START_MESSAGE : START_MESSAGE_NO_BUTTON,
    parse_mode: undefined, // oddiy matn — formatlash kerak emas
    disable_web_page_preview: true,
    reply_markup: keyboard || undefined,
  });

  if (!response.ok) {
    log.error(`/start javobi yuborilmadi (chat ${chatId}): ${response.error}`);
    return;
  }

  // Chat pastida doimiy "Menyuni ochish" tugmasi (shaxsiy chatlarda)
  if (message.chat.type === 'private') {
    const replyKeyboard = menuReplyKeyboard();
    if (replyKeyboard) {
      await api.sendMessage({
        chat_id: chatId,
        text: `\u{1F44C} Menyu doim shu tugmada: ${MENU_BUTTON_TEXT}`,
        reply_markup: replyKeyboard,
      });
    }
  }

  log.info(`/start — chat ${chatId} (${message.from?.username || message.from?.first_name || 'anonim'})`);
}

async function handleMenu(message) {
  const keyboard = menuWebAppKeyboard();
  await api.sendMessage({
    chat_id: message.chat.id,
    text: keyboard
      ? '\u{1F355} Menyuni ochish uchun tugmani bosing \u{1F447}'
      : '⚠️ Mini App manzili hali sozlanmagan (MINI_APP_URL).',
    reply_markup: keyboard || undefined,
  });
}

async function handleHelp(message) {
  await api.sendMessage({
    chat_id: message.chat.id,
    text: HELP_MESSAGE,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: menuWebAppKeyboard() || undefined,
  });
}

/** Mini App ichidan Telegram.WebApp.sendData() bilan kelgan buyurtma (ixtiyoriy yo'l). */
async function handleWebAppData(message) {
  const orderService = require('../services/order.service');
  let payload;
  try {
    payload = JSON.parse(message.web_app_data.data);
  } catch {
    await api.sendMessage({ chat_id: message.chat.id, text: '⚠️ Buyurtma ma’lumotlari o’qilmadi.' });
    return;
  }

  try {
    const result = await orderService.createOrder(
      {
        ...payload,
        telegramUser: message.from,
      },
      { source: 'web_app_data' }
    );
    log.info(`web_app_data orqali buyurtma: ${result.order.publicId}`);
  } catch (error) {
    const text =
      error.name === 'ValidationError'
        ? `⚠️ ${error.message}`
        : '⚠️ Buyurtmani saqlashda xatolik. Qayta urinib ko’ring.';
    await api.sendMessage({ chat_id: message.chat.id, text });
    log.error(`web_app_data buyurtmasi saqlanmadi: ${error.message}`);
  }
}

async function handleMessage(message) {
  if (message.web_app_data) return handleWebAppData(message);

  const text = (message.text || '').trim();
  if (!text) return;

  // "/start", "/start abc", "/start@mr_food_bot"
  const command = text.split(/\s+/)[0].toLowerCase().split('@')[0];

  if (command === '/start') return handleStart(message);
  if (command === '/menu' || command === '/buyurtma') return handleMenu(message);
  if (command === '/help' || command === '/yordam') return handleHelp(message);

  // Guruhlarda begona matnlarga javob bermaymiz
  if (message.chat.type !== 'private') return;

  if (text === MENU_BUTTON_TEXT) return handleMenu(message);

  await api.sendMessage({
    chat_id: message.chat.id,
    text: 'Buyurtma berish uchun pastdagi tugmani bosing \u{1F447}',
    reply_markup: menuWebAppKeyboard() || undefined,
  });
}

// ---------------------------------------------------------------------------
// callback_query — oshxona guruhidagi holat tugmalari
// ---------------------------------------------------------------------------

function isAuthorizedForStatusChange(callbackQuery) {
  const chatId = callbackQuery.message?.chat?.id;
  const fromId = callbackQuery.from?.id;

  if (env.telegram.hasKitchenChat && String(chatId) === String(env.telegram.kitchenChatId)) return true;
  if (env.telegram.adminIds.length > 0 && env.telegram.adminIds.includes(String(fromId))) return true;

  // Guruh ulanmagan (chat ID hali yozilmagan) bo'lsa — faqat adminlar ro'yxati hal qiladi.
  if (!env.telegram.hasKitchenChat && env.telegram.adminIds.length === 0) return true;

  return false;
}

async function handleCallbackQuery(callbackQuery) {
  const parsed = parseCallbackData(callbackQuery.data);

  if (!parsed || parsed.action !== 'status') {
    await api.answerCallbackQuery({ callback_query_id: callbackQuery.id });
    return;
  }

  // Bir xil tugma ikki marta bosilishidan himoya (tez bosishlar)
  const guardKey = `${callbackQuery.message?.message_id}:${callbackQuery.data}`;
  if (state.processedCallbacks.has(guardKey)) {
    await api.answerCallbackQuery({ callback_query_id: callbackQuery.id, text: 'Allaqachon bajarildi' });
    return;
  }
  state.processedCallbacks.add(guardKey);
  setTimeout(() => state.processedCallbacks.delete(guardKey), 10_000);

  if (!isAuthorizedForStatusChange(callbackQuery)) {
    await api.answerCallbackQuery({
      callback_query_id: callbackQuery.id,
      text: 'Bu amal uchun ruxsat yo’q',
      show_alert: true,
    });
    return;
  }

  const orderService = require('../services/order.service');
  const changedBy =
    callbackQuery.from?.username
      ? `@${callbackQuery.from.username}`
      : [callbackQuery.from?.first_name, callbackQuery.from?.last_name].filter(Boolean).join(' ') || 'oshxona';

  try {
    const result = await orderService.updateOrderStatus(parsed.orderId, parsed.status, {
      source: 'telegram',
      changedBy,
    });

    const meta = STATUS_META[result.order.status] || {};
    await api.answerCallbackQuery({
      callback_query_id: callbackQuery.id,
      text: `${meta.emoji || ''} ${result.statusLabel}`,
    });
  } catch (error) {
    const text =
      error.statusCode === 404
        ? 'Buyurtma topilmadi'
        : error.message || 'Holatni o’zgartirib bo’lmadi';
    await api.answerCallbackQuery({ callback_query_id: callbackQuery.id, text, show_alert: true });
    log.warn(`callback xatosi (${parsed.orderId} -> ${parsed.status}): ${error.message}`);
  }
}

/** Har qanday update uchun yagona kirish nuqtasi (webhook ham, polling ham shuni chaqiradi). */
async function handleUpdate(update) {
  try {
    if (update.message) return await handleMessage(update.message);
    if (update.edited_message) return;
    if (update.callback_query) return await handleCallbackQuery(update.callback_query);
  } catch (error) {
    log.error(`Update ishlanmadi (${update.update_id}): ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Ishga tushirish: webhook / polling
// ---------------------------------------------------------------------------

const ALLOWED_UPDATES = ['message', 'callback_query'];

async function setupCommands() {
  await api.setMyCommands({
    commands: [
      { command: 'start', description: 'Menyuni ochish' },
      { command: 'menu', description: 'Mini App menyusi' },
      { command: 'help', description: 'Yordam' },
    ],
  });

  // Chat oynasidagi "Menu" tugmasini Mini App'ga bog'lash
  if (env.miniAppUrlIsValid) {
    await api.setChatMenuButton({
      menu_button: { type: 'web_app', text: 'Menyu', web_app: { url: env.miniAppUrl } },
    });
  }
}

async function startWebhook() {
  const webhookUrl = env.telegram.webhookUrl;

  // Konflikt bo'lmasligi uchun: avval polling to'xtaydi, keyin webhook o'rnatiladi.
  stopPolling();

  const info = await api.getWebhookInfo();
  const alreadySet = info.ok && info.result.url === webhookUrl;

  if (!alreadySet) {
    const result = await api.setWebhook({
      url: webhookUrl,
      secret_token: env.telegram.webhookSecret,
      allowed_updates: ALLOWED_UPDATES,
      drop_pending_updates: false,
      max_connections: 40,
    });

    if (!result.ok) {
      state.lastWebhookError = String(result.error || 'noma’lum xato');
      log.error(`Webhook o’rnatilmadi (${webhookUrl}): ${state.lastWebhookError}`);
      log.warn('Polling rejimiga o’tilmoqda');
      return startPolling();
    }
    state.lastWebhookError = null;
    log.info(`Webhook o’rnatildi: ${webhookUrl}`);
  } else {
    log.info(`Webhook allaqachon o’rnatilgan: ${webhookUrl}`);
  }

  state.mode = 'webhook';
  state.started = true;
}

async function pollOnce() {
  if (state.polling.stopping) return;

  const response = await api.getUpdates({
    offset: state.polling.offset,
    timeout: env.telegram.pollingTimeout,
    allowed_updates: ALLOWED_UPDATES,
  });

  if (!response.ok) {
    // 409 — boshqa instance polling/webhook qilmoqda
    if (response.code === 409) {
      state.polling.failures += 1;
      log.warn(`Telegram 409 (konflikt): ${response.error}. Webhook o’chirilib qayta urinamiz.`);
      await api.deleteWebhook({ drop_pending_updates: false });
    } else if (response.error) {
      state.polling.failures += 1;
      log.debug(`getUpdates xatosi: ${response.error}`);
    }

    const backoff = Math.min(1000 * 2 ** Math.min(state.polling.failures, 5), 30_000);
    state.polling.timer = setTimeout(pollOnce, backoff);
    return;
  }

  state.polling.failures = 0;

  for (const update of response.result) {
    state.polling.offset = update.update_id + 1;
    await handleUpdate(update);
  }

  state.polling.timer = setTimeout(pollOnce, 100);
}

async function startPolling() {
  stopPolling();
  state.polling.stopping = false;

  // Webhook qolgan bo'lsa polling ishlamaydi — avval o'chiramiz (409 konflikt oldini olish).
  const removed = await api.deleteWebhook({ drop_pending_updates: false });
  if (removed.ok) log.debug('Eski webhook o’chirildi (polling uchun)');

  state.mode = 'polling';
  state.started = true;
  state.polling.active = true;
  log.info(`Polling rejimi ishga tushdi (timeout: ${env.telegram.pollingTimeout}s)`);
  pollOnce();
}

function stopPolling() {
  state.polling.stopping = true;
  state.polling.active = false;
  if (state.polling.timer) {
    clearTimeout(state.polling.timer);
    state.polling.timer = null;
  }
}

async function startBot() {
  if (env.telegram.mode === 'off') {
    state.mode = 'off';
    log.warn(
      env.telegram.hasBotToken
        ? 'Bot o’chirilgan (BOT_MODE=off)'
        : 'TELEGRAM_BOT_TOKEN yo’q — bot ishga tushmadi, REST API ishlashda davom etadi'
    );
    return { mode: 'off', ok: false };
  }

  const me = await api.getMe();
  if (!me.ok) {
    log.error(`Bot tokeni tekshirilmadi: ${me.error}. Bot ishga tushmadi (API ishlayapti).`);
    state.mode = 'off';
    return { mode: 'off', ok: false, error: me.error };
  }

  state.me = me.result;
  log.info(`Bot ulandi: @${me.result.username} (${me.result.first_name})`);

  if (!env.miniAppUrlIsValid) {
    log.warn(
      `MINI_APP_URL haqiqiy HTTPS manzil emas ("${env.miniAppUrl}") — ` +
        '/start xabari Web App tugmasisiz yuboriladi. Vercel domenini .env ga yozing.'
    );
  }

  await setupCommands();

  if (env.telegram.mode === 'webhook') await startWebhook();
  else await startPolling();

  return { mode: state.mode, ok: true, username: me.result.username };
}

async function stopBot() {
  stopPolling();
  state.started = false;
}

function botStatus() {
  return {
    mode: state.mode,
    configuredMode: env.telegram.modeInput,
    started: state.started,
    username: state.me?.username || null,
    hasToken: env.telegram.hasBotToken,
    kitchenChatConnected: env.telegram.hasKitchenChat,
    miniAppUrl: env.miniAppUrl,
    miniAppUrlIsValid: env.miniAppUrlIsValid,
    webhookUrl: env.telegram.mode === 'webhook' ? env.telegram.webhookUrl : null,
    polling: state.polling.active,
    lastWebhookError: state.lastWebhookError,
    webhookSecretWasFixed: env.telegram.webhookSecretWasFixed,
  };
}

module.exports = { startBot, stopBot, handleUpdate, botStatus };
