'use strict';

const express = require('express');

const orderService = require('../services/order.service');
const { requireAdmin, createRateLimiter } = require('../middleware');
const { STATUS_LIST, STATUS_META } = require('../lib/order-status');

const router = express.Router();

const orderLimiter = createRateLimiter();

function clientIp(req) {
  const forwarded = req.get('x-forwarded-for');
  return (forwarded ? forwarded.split(',')[0].trim() : req.ip) || null;
}

/**
 * POST /api/orders
 * Savatchadagi mahsulotlar + pizza o'lchami + Order Bump + mijoz ma'lumotlari.
 * Narxlar SERVERDAGI menyu bo'yicha qayta hisoblanadi, status = NEW.
 * Oshxona guruhi ulanmagan bo'lsa ham 201 qaytaradi (notification.kitchen = "skipped").
 */
router.post('/', orderLimiter, async (req, res, next) => {
  try {
    const result = await orderService.createOrder(req.body || {}, {
      clientIp: clientIp(req),
      source: req.get('x-client-source') || undefined,
    });

    res.status(201).json({
      success: true,
      data: {
        order: result.order,
        orderId: result.order.id,
        publicId: result.order.publicId,
        status: result.order.status,
        total: result.order.totals.total,
      },
      notification: result.notification,
      warnings: result.warnings.length > 0 ? result.warnings : undefined,
      message: `Buyurtma qabul qilindi: ${result.order.publicId}`,
    });
  } catch (error) {
    next(error);
  }
});

/** GET /api/orders/statuses — mavjud holatlar (frontend/admin uchun). */
router.get('/statuses', (req, res) => {
  res.json({
    success: true,
    data: STATUS_LIST.map((status) => ({ status, ...STATUS_META[status] })),
  });
});

/** GET /api/orders — admin ro'yxati (x-api-key kerak). */
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const result = await orderService.listOrders({
      status: req.query.status,
      limit: req.query.limit,
      offset: req.query.offset,
    });
    res.json({ success: true, data: result.items, meta: { total: result.total, limit: result.limit, offset: result.offset } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/orders/:id — id (3) yoki publicId (MF-000003) bo'yicha. */
router.get('/:id', async (req, res, next) => {
  try {
    const order = await orderService.getOrder(req.params.id);
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/orders/:id/status
 * Body: { "status": "PREPARING", "note": "..." }
 * Himoya: x-api-key (ADMIN_API_KEY). O'tish qoidalari tekshiriladi.
 */
router.patch('/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const result = await orderService.updateOrderStatus(req.params.id, req.body?.status, {
      source: 'api',
      changedBy: req.body?.changedBy || 'admin-api',
      note: req.body?.note || null,
    });

    res.json({
      success: true,
      data: result.order,
      meta: { previousStatus: result.previousStatus, statusLabel: result.statusLabel },
      message: `Holat o’zgartirildi: ${result.statusLabel}`,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
