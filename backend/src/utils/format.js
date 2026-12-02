'use strict';

const { CURRENCY } = require('../data/menu');

/** 120000 -> "120 000 so'm" */
function formatMoney(amount, withCurrency = true) {
  const value = Number(amount) || 0;
  const formatted = Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return withCurrency ? `${formatted} ${CURRENCY}` : formatted;
}

/** Telegram HTML parse_mode uchun xavfsizlash. */
function escapeHtml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Telefon raqamini +998XXXXXXXXX ko'rinishiga keltiradi (iloji bo'lsa). */
function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  let only = digits.replace(/\+/g, '');
  if (only.length === 9) only = `998${only}`;
  if (only.length === 12 && only.startsWith('998')) return `+${only}`;
  if (digits.startsWith('+')) return `+${only}`;
  return only;
}

function isValidPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

/** Matnni tozalab, uzunligini cheklaydi. */
function cleanText(value, maxLength = 500) {
  if (value === undefined || value === null) return '';
  return String(value).replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/** "MF-000123" ko'rinishidagi ommaviy raqam. */
function buildPublicId(sequence) {
  return `MF-${String(sequence).padStart(6, '0')}`;
}

/** Toshkent vaqti bo'yicha sana-vaqt. */
function formatDateTime(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tashkent',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(date));
    const get = (type) => (parts.find((part) => part.type === type) || {}).value || '';
    return `${get('day')}.${get('month')}.${get('year')} ${get('hour')}:${get('minute')}`;
  } catch {
    return new Date(date).toISOString().replace('T', ' ').slice(0, 16);
  }
}

module.exports = {
  formatMoney,
  escapeHtml,
  normalizePhone,
  isValidPhone,
  cleanText,
  buildPublicId,
  formatDateTime,
  CURRENCY,
};
