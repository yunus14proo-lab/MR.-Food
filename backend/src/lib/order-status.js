'use strict';

/**
 * Buyurtma holatlari va ularning o'tish qoidalari.
 * Boshlang'ich holat — NEW.
 */

const STATUS = {
  NEW: 'NEW',
  ACCEPTED: 'ACCEPTED',
  PREPARING: 'PREPARING',
  ON_THE_WAY: 'ON_THE_WAY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
};

const STATUS_LIST = Object.keys(STATUS);

/** Oshxona guruhidagi tugmalar va mijozga ko'rinadigan matnlar. */
const STATUS_META = {
  NEW: { label: 'Yangi buyurtma', buttonLabel: 'Qabul qilish', emoji: '🆕', step: 0 },
  ACCEPTED: { label: 'Qabul qilindi', buttonLabel: 'Qabul qilish', emoji: '✅', step: 1 },
  PREPARING: { label: 'Tayyorlanmoqda', buttonLabel: 'Tayyorlanmoqda', emoji: '👨‍🍳', step: 2 },
  ON_THE_WAY: { label: "Yo'lga chiqdi", buttonLabel: "Yo'lga chiqdi", emoji: '🛵', step: 3 },
  DELIVERED: { label: 'Yetkazildi', buttonLabel: 'Yetkazildi', emoji: '🎉', step: 4 },
  CANCELLED: { label: 'Bekor qilindi', buttonLabel: 'Bekor qilish', emoji: '❌', step: -1 },
};

/** Guruhdagi inline tugmalar tartibi. */
const ACTION_BUTTONS = [
  { status: STATUS.ACCEPTED, label: '✅ Qabul qilish' },
  { status: STATUS.PREPARING, label: '👨‍🍳 Tayyorlanmoqda' },
  { status: STATUS.ON_THE_WAY, label: "🛵 Yo'lga chiqdi" },
  { status: STATUS.DELIVERED, label: '🎉 Yetkazildi' },
  { status: STATUS.CANCELLED, label: '❌ Bekor qilish' },
];

const TERMINAL_STATUSES = [STATUS.DELIVERED, STATUS.CANCELLED];

/** Ruxsat etilgan o'tishlar. */
const TRANSITIONS = {
  NEW: [STATUS.ACCEPTED, STATUS.PREPARING, STATUS.ON_THE_WAY, STATUS.DELIVERED, STATUS.CANCELLED],
  ACCEPTED: [STATUS.PREPARING, STATUS.ON_THE_WAY, STATUS.DELIVERED, STATUS.CANCELLED],
  PREPARING: [STATUS.ON_THE_WAY, STATUS.DELIVERED, STATUS.CANCELLED],
  ON_THE_WAY: [STATUS.DELIVERED, STATUS.CANCELLED],
  DELIVERED: [],
  CANCELLED: [],
};

function normalizeStatus(value) {
  if (!value) return null;
  const key = String(value).trim().toUpperCase().replace(/[\s-]+/g, '_');
  const aliases = {
    PENDING: STATUS.NEW,
    CREATED: STATUS.NEW,
    CONFIRMED: STATUS.ACCEPTED,
    ACCEPT: STATUS.ACCEPTED,
    COOKING: STATUS.PREPARING,
    IN_PROGRESS: STATUS.PREPARING,
    DELIVERING: STATUS.ON_THE_WAY,
    ON_WAY: STATUS.ON_THE_WAY,
    ONTHEWAY: STATUS.ON_THE_WAY,
    SHIPPED: STATUS.ON_THE_WAY,
    COMPLETED: STATUS.DELIVERED,
    DONE: STATUS.DELIVERED,
    CANCEL: STATUS.CANCELLED,
    CANCELED: STATUS.CANCELLED,
    REJECTED: STATUS.CANCELLED,
  };
  if (STATUS[key]) return STATUS[key];
  return aliases[key] || null;
}

function isTerminal(status) {
  return TERMINAL_STATUSES.includes(status);
}

/** @returns {{ok: true} | {ok: false, code, message}} */
function canTransition(from, to) {
  if (!STATUS[to]) {
    return { ok: false, code: 'INVALID_STATUS', message: `Noto'g'ri holat: ${to}` };
  }
  if (from === to) {
    return { ok: false, code: 'SAME_STATUS', message: `Buyurtma allaqachon "${STATUS_META[to].label}" holatida` };
  }
  if (isTerminal(from)) {
    return {
      ok: false,
      code: 'TERMINAL_STATUS',
      message: `Buyurtma "${STATUS_META[from].label}" — holatini o'zgartirish mumkin emas`,
    };
  }
  if (!(TRANSITIONS[from] || []).includes(to)) {
    return {
      ok: false,
      code: 'TRANSITION_NOT_ALLOWED',
      message: `"${STATUS_META[from].label}" dan "${STATUS_META[to].label}" ga o'tish mumkin emas`,
    };
  }
  return { ok: true };
}

/** Berilgan holatdan keyin guruhda ko'rsatiladigan tugmalar. */
function nextActionButtons(status) {
  const allowed = TRANSITIONS[status] || [];
  return ACTION_BUTTONS.filter((button) => allowed.includes(button.status));
}

module.exports = {
  STATUS,
  STATUS_LIST,
  STATUS_META,
  ACTION_BUTTONS,
  TERMINAL_STATUSES,
  TRANSITIONS,
  normalizeStatus,
  isTerminal,
  canTransition,
  nextActionButtons,
};
