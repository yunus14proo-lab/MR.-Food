'use strict';

/**
 * Telegram Bot API uchun minimal, dependency-siz klient (Node 18+ fetch).
 * Token yo'q bo'lsa — xatolik tashlamaydi, {ok:false, skipped:true} qaytaradi.
 */

const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');

const log = createLogger('telegram:api');

const DEFAULT_TIMEOUT_MS = 20_000;

function apiUrl(method) {
  return `${env.telegram.apiBase}/bot${env.telegram.botToken}/${method}`;
}

/**
 * @returns {Promise<{ok: boolean, result?: any, error?: string, code?: number, skipped?: boolean, retryAfter?: number}>}
 */
async function callApi(method, payload = {}, { timeoutMs = DEFAULT_TIMEOUT_MS, silent = false } = {}) {
  if (!env.telegram.hasBotToken) {
    if (!silent) log.warn(`"${method}" o'tkazib yuborildi — TELEGRAM_BOT_TOKEN yo'q`);
    return { ok: false, skipped: true, error: 'TELEGRAM_BOT_TOKEN topilmadi' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(apiUrl(method), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.ok !== true) {
      const description = data.description || `HTTP ${response.status}`;
      if (!silent) log.error(`"${method}" xatosi: ${description}`);
      return {
        ok: false,
        error: description,
        code: data.error_code || response.status,
        retryAfter: data.parameters?.retry_after,
      };
    }

    return { ok: true, result: data.result };
  } catch (error) {
    const message = error.name === 'AbortError' ? 'Telegram API javob bermadi (timeout)' : error.message;
    if (!silent) log.error(`"${method}" tarmoq xatosi: ${message}`);
    return { ok: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}

const sendMessage = (payload) => callApi('sendMessage', payload);
const editMessageText = (payload) => callApi('editMessageText', payload);
const editMessageReplyMarkup = (payload) => callApi('editMessageReplyMarkup', payload);
const answerCallbackQuery = (payload) => callApi('answerCallbackQuery', payload, { silent: true });
const getMe = () => callApi('getMe');
const setMyCommands = (payload) => callApi('setMyCommands', payload);
const setChatMenuButton = (payload) => callApi('setChatMenuButton', payload);
const getWebhookInfo = () => callApi('getWebhookInfo');
const setWebhook = (payload) => callApi('setWebhook', payload);
const deleteWebhook = (payload = {}) => callApi('deleteWebhook', payload);
const getUpdates = (payload) =>
  callApi('getUpdates', payload, { timeoutMs: (payload?.timeout || 30) * 1000 + 10_000, silent: true });

module.exports = {
  callApi,
  sendMessage,
  editMessageText,
  editMessageReplyMarkup,
  answerCallbackQuery,
  getMe,
  setMyCommands,
  setChatMenuButton,
  getWebhookInfo,
  setWebhook,
  deleteWebhook,
  getUpdates,
};
