'use strict';

const express = require('express');

const menuService = require('../lib/menu-service');

const router = express.Router();

/**
 * GET /api/menu
 * Butun menyu: kategoriyalar, mahsulotlar, 4 o'lchamli pizza narxlari,
 * rasm yo'llari (/images/mr-food/...), brend va yetkazib berish ma'lumotlari,
 * Order Bump takliflari.
 */
router.get('/', (req, res) => {
  const menu = menuService.getPublicMenu();
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ success: true, data: menu });
});

/** GET /api/menu/categories — faqat kategoriyalar ro'yxati (mahsulotlarsiz). */
router.get('/categories', (req, res) => {
  const menu = menuService.getPublicMenu();
  res.json({
    success: true,
    data: menu.categories.map(({ items, ...category }) => category),
  });
});

/** GET /api/menu/categories/:categoryId — bitta kategoriya mahsulotlari bilan. */
router.get('/categories/:categoryId', (req, res, next) => {
  const menu = menuService.getPublicMenu();
  const category = menu.categories.find((item) => item.id === req.params.categoryId);
  if (!category) {
    const error = new Error(`Kategoriya topilmadi: ${req.params.categoryId}`);
    error.statusCode = 404;
    error.code = 'CATEGORY_NOT_FOUND';
    return next(error);
  }
  return res.json({ success: true, data: category });
});

/** GET /api/menu/items/:productId — bitta mahsulot (narx/o'lchamlar bilan). */
router.get('/items/:productId', (req, res, next) => {
  const found = menuService.findProduct(req.params.productId);
  if (!found) {
    const error = new Error(`Mahsulot topilmadi: ${req.params.productId}`);
    error.statusCode = 404;
    error.code = 'PRODUCT_NOT_FOUND';
    return next(error);
  }
  return res.json({ success: true, data: found.item });
});

/** GET /api/menu/order-bump — Order Bump takliflari. */
router.get('/order-bump', (req, res) => {
  res.json({ success: true, data: menuService.getPublicMenu().orderBump });
});

/** GET /api/menu/delivery — yetkazib berish shartlari (Bo'ston ichida bepul). */
router.get('/delivery', (req, res) => {
  res.json({ success: true, data: menuService.getPublicMenu().delivery });
});

module.exports = router;
