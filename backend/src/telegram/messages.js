'use strict';

const { env } = require('../config/env');
const { escapeHtml, formatMoney, formatDateTime } = require('../utils/format');
const { STATUS, STATUS_META } = require('../lib/order-status');
const menuService = require('../lib/menu-service');

/** Yetkazib berish matnlari — narx va chegara bitta joyda (env) belgilanadi. */
function deliveryText() {
  return menuService.deliveryNotes().uz;
}

/**
 * /start xabari.
 * Yetkazib berish qoidasi: summa chegaradan kam bo'lsa belgilangan narx,
 * chegaradan yuqori bo'lsa BEPUL. Narxlar env'dan olinadi, shuning uchun
 * xabar Mini App va buyurtma hisobi bilan doimo bir xil bo'ladi.
 */
const START_MESSAGE = [
  '\u{1F355} MR. FooD’ga xush kelibsiz!',
  "Issiq va sersuv pizzalar, mazali burgerlar hamda lavashlar sizni kutmoqda.",
  `\u{1F6F5} ${deliveryText().fee}. ${deliveryText().free}`,
  'Buyurtma berish uchun pastdagi tugmani bosing \u{1F447}',
].join('\n');

/** Mini App URL noto'g'ri bo'lsa (hali Vercel domeni yozilmagan) — tugmasiz variant. */
const START_MESSAGE_NO_BUTTON = `${START_MESSAGE}\n\n⚠️ Mini App manzili hali sozlanmagan (MINI_APP_URL).`;

const MENU_BUTTON_TEXT = '\u{1F355} Menyuni ochish';

const HELP_MESSAGE = [
  `<b>${escapeHtml(env.brand.name)}</b> — yordam`,
  '',
  '/start — botni ishga tushirish va menyuni ochish',
  '/menu — Mini App menyusini ochish',
  '/help — yordam',
  '',
  `\u{1F6F5} ${deliveryText().fee}`,
  `\u{1F381} ${deliveryText().free}`,
  `\u{1F552} Ish vaqti: ${escapeHtml(env.brand.workHours)}`,
  env.brand.phone ? `\u{1F4DE} Aloqa: ${escapeHtml(env.brand.phone)}` : '',
]
  .filter(Boolean)
  .join('\n');

function deliveryLine(order) {
  if (order.delivery.type === 'pickup') return '\u{1F3EC} Olib ketish';
  const zone = escapeHtml(order.delivery.zone || "Bo'ston");
  const fee = order.delivery.fee === 0 ? 'bepul' : formatMoney(order.delivery.fee);
  return `\u{1F6F5} Yetkazish: ${zone} (${fee})`;
}

function paymentLabel(method) {
  const labels = { cash: 'Naqd pul', card: 'Karta (kuryerga)', click: 'Click / Payme' };
  return labels[method] || method;
}

/** Oshxona guruhiga yuboriladigan buyurtma cheki (HTML parse_mode). */
function buildKitchenReceipt(order) {
  const meta = STATUS_META[order.status] || STATUS_META[STATUS.NEW];
  const regularItems = order.items.filter((item) => !item.isBump);
  const bumpItems = order.items.filter((item) => item.isBump);

  const lines = [];

  lines.push(`${meta.emoji} <b>${order.status === STATUS.NEW ? 'YANGI BUYURTMA' : meta.label.toUpperCase()}</b>`);
  lines.push(`\u{1F9FE} Raqam: <code>${escapeHtml(order.publicId)}</code>`);
  lines.push(`\u{1F552} ${escapeHtml(formatDateTime(order.createdAt))}`);
  lines.push('');
  lines.push(`\u{1F464} <b>Mijoz:</b> ${escapeHtml(order.customer.name)}`);
  lines.push(`\u{1F4DE} <b>Telefon:</b> <code>${escapeHtml(order.customer.phone)}</code>`);
  if (order.customer.address) lines.push(`\u{1F4CD} <b>Manzil:</b> ${escapeHtml(order.customer.address)}`);
  if (order.customer.landmark) lines.push(`\u{1F9ED} Mo’ljal: ${escapeHtml(order.customer.landmark)}`);
  lines.push(deliveryLine(order));
  lines.push(`\u{1F4B3} To’lov: ${escapeHtml(paymentLabel(order.payment.method))}`);
  lines.push('');
  lines.push('\u{1F9FA} <b>Buyurtma tarkibi:</b>');

  regularItems.forEach((item, index) => {
    const size = item.sizeLabel ? ` <i>(${escapeHtml(item.sizeLabel)})</i>` : '';
    lines.push(
      `${index + 1}. ${escapeHtml(item.name)}${size} × ${item.quantity} — <b>${formatMoney(item.lineTotal)}</b>`
    );
  });

  if (bumpItems.length > 0) {
    lines.push('');
    lines.push('\u{1F381} <b>Qo’shimcha (Order Bump):</b>');
    for (const item of bumpItems) {
      lines.push(`• ${escapeHtml(item.name)} × ${item.quantity} — <b>${formatMoney(item.lineTotal)}</b>`);
    }
  }

  lines.push('');
  lines.push(`Taomlar: ${formatMoney(order.totals.itemsTotal)}`);
  if (order.totals.bumpTotal > 0) lines.push(`Qo’shimcha: ${formatMoney(order.totals.bumpTotal)}`);
  lines.push(
    `Yetkazib berish: ${order.totals.deliveryFee === 0 ? 'Bepul \u{1F389}' : formatMoney(order.totals.deliveryFee)}`
  );
  lines.push(`\u{1F4B0} <b>JAMI: ${formatMoney(order.totals.total)}</b>`);

  if (order.customer.comment) {
    lines.push('');
    lines.push(`\u{1F4AC} <b>Izoh:</b> ${escapeHtml(order.customer.comment)}`);
  }

  const tg = order.telegram;
  if (tg.userId || tg.username) {
    const username = tg.username ? `@${escapeHtml(tg.username)}` : escapeHtml(tg.name || '');
    lines.push('');
    lines.push(`\u{1F4F1} Telegram: ${username}${tg.userId ? ` (<code>${escapeHtml(tg.userId)}</code>)` : ''}`);
  }

  lines.push('');
  lines.push(`\u{1F4CC} <b>Holat:</b> ${meta.emoji} ${escapeHtml(meta.label)}`);

  const lastLog = order.statusHistory && order.statusHistory[order.statusHistory.length - 1];
  if (lastLog && order.status !== STATUS.NEW) {
    const by = lastLog.changedBy ? ` — ${escapeHtml(lastLog.changedBy)}` : '';
    lines.push(`<i>O’zgartirildi: ${escapeHtml(formatDateTime(lastLog.createdAt))}${by}</i>`);
  }

  return lines.join('\n');
}

/** Mijozga holat o'zgargani haqida xabar. */
function buildCustomerStatusMessage(order) {
  const meta = STATUS_META[order.status] || {};
  const texts = {
    ACCEPTED: 'Buyurtmangiz qabul qilindi! Tez orada tayyorlashga kirishamiz.',
    PREPARING: 'Buyurtmangiz tayyorlanmoqda \u{1F468}‍\u{1F373}',
    ON_THE_WAY: 'Kuryer buyurtmangiz bilan yo’lga chiqdi \u{1F6F5}',
    DELIVERED: 'Buyurtmangiz yetkazildi. Yoqimli ishtaha! \u{1F60B}',
    CANCELLED: 'Buyurtmangiz bekor qilindi. Savollar bo’lsa biz bilan bog’laning.',
  };

  return [
    `${meta.emoji || ''} <b>${escapeHtml(meta.label || order.status)}</b>`,
    `Buyurtma raqami: <code>${escapeHtml(order.publicId)}</code>`,
    '',
    escapeHtml(texts[order.status] || ''),
    '',
    `\u{1F4B0} Jami: <b>${formatMoney(order.totals.total)}</b>`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}

/** Mijozga buyurtma qabul qilingani haqida tasdiq (Mini App'dan keyin). */
function buildCustomerConfirmation(order) {
  return [
    '✅ <b>Buyurtmangiz qabul qilindi!</b>',
    `\u{1F9FE} Raqam: <code>${escapeHtml(order.publicId)}</code>`,
    `\u{1F4B0} Jami: <b>${formatMoney(order.totals.total)}</b>`,
    order.delivery.type === 'pickup'
      ? '\u{1F3EC} Olib ketish'
      : order.totals.deliveryFee === 0
        ? '\u{1F6F5} Yetkazib berish — BEPUL \u{1F389}'
        : `\u{1F6F5} Yetkazib berish: ${formatMoney(order.totals.deliveryFee)}`,
    '',
    'Operatorlarimiz tez orada siz bilan bog’lanadi. Rahmat! \u{1F355}',
  ]
    .filter(Boolean)
    .join('\n');
}

module.exports = {
  START_MESSAGE,
  START_MESSAGE_NO_BUTTON,
  MENU_BUTTON_TEXT,
  HELP_MESSAGE,
  buildKitchenReceipt,
  buildCustomerStatusMessage,
  buildCustomerConfirmation,
  paymentLabel,
};
