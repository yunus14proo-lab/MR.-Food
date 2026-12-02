'use strict';

const { STATUS_META } = require('../lib/order-status');

function toIso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Baza yozuvini API javobiga aylantiradi (prisma va file driver uchun bir xil). */
function serializeOrder(row) {
  if (!row) return null;
  const meta = STATUS_META[row.status] || {};

  return {
    id: row.id,
    publicId: row.publicId,
    status: row.status,
    statusLabel: meta.label || row.status,
    statusEmoji: meta.emoji || '',
    customer: {
      name: row.customerName,
      phone: row.phone,
      address: row.address || null,
      landmark: row.landmark || null,
      comment: row.comment || null,
    },
    delivery: {
      type: row.deliveryType,
      zoneId: row.deliveryZoneId,
      zone: row.deliveryZone,
      fee: row.deliveryFee,
      isFree: (row.deliveryFee || 0) === 0,
    },
    payment: { method: row.paymentMethod },
    items: (row.items || []).map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.name,
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      sizeId: item.sizeId || null,
      sizeLabel: item.sizeLabel || null,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      isBump: Boolean(item.isBump),
      bumpOfferId: item.bumpOfferId || null,
    })),
    totals: {
      itemsTotal: row.itemsTotal,
      bumpTotal: row.bumpTotal || 0,
      deliveryFee: row.deliveryFee || 0,
      total: row.total,
    },
    telegram: {
      userId: row.telegramUserId || null,
      username: row.telegramUsername || null,
      name: row.telegramName || null,
      kitchenChatId: row.kitchenChatId || null,
      kitchenMessageId: row.kitchenMessageId || null,
    },
    source: row.source || 'mini-app',
    statusHistory: (row.statusLogs || []).map((log) => ({
      status: log.status,
      fromStatus: log.fromStatus || null,
      source: log.source,
      changedBy: log.changedBy || null,
      note: log.note || null,
      createdAt: toIso(log.createdAt),
    })),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

module.exports = { serializeOrder, toIso };
