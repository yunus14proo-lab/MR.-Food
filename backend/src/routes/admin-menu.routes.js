'use strict';

/**
 * Admin panel API — menyuni boshqarish (kategoriya, taom, rasm).
 * Hammasi `x-api-key: <ADMIN_API_KEY>` bilan himoyalangan.
 *
 * Rasmlar BAZADA saqlanadi (menu_images jadvali), shuning uchun Render
 * qayta ishga tushganda ham yo'qolmaydi.
 */

const express = require('express');

const { requireAdmin } = require('../middleware');
const menuRepo = require('../repo/menu-repo');
const menuStore = require('../lib/menu-store');
const menuService = require('../lib/menu-service');
const { createLogger } = require('../utils/logger');

const log = createLogger('admin:menu');
const router = express.Router();

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

/* ------------------------------ Yordamchilar --------------------------- */

function fail(res, status, code, message, details) {
  return res.status(status).json({ success: false, error: { code, message, details } });
}

/** 'Pizza Margarita' -> 'pizza-margarita' */
function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9Ѐ-ӿ]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function toInt(value) {
  const n = Number.parseInt(String(value ?? '').trim(), 10);
  return Number.isFinite(n) ? n : null;
}

/** Baza yo'q bo'lsa menyu tahrirlanmaydi — buni aniq aytamiz. */
function requireEditableMenu(req, res, next) {
  if (!menuRepo.isAvailable()) {
    return fail(
      res,
      503,
      'MENU_NOT_EDITABLE',
      'Menyu hozir tahrirlanmaydi: ma’lumotlar bazasi ulanmagan (DATABASE_URL). Menyu statik fayldan o‘qilmoqda.'
    );
  }
  return next();
}

/* -------------------------------- Holat -------------------------------- */

/** GET /api/admin/menu — admin uchun to'liq menyu (nofaollari bilan). */
router.get('/menu', requireAdmin, async (req, res, next) => {
  try {
    const editable = menuRepo.isAvailable();
    const categories = editable ? await menuRepo.loadForAdmin() : null;

    res.json({
      success: true,
      data: {
        store: menuStore.status(),
        editable,
        categories: categories || [],
        // Pizza o'lchamlari uchun tayyor shablon
        sizeTemplate: menuService.getCatalog().pizzaSizes,
      },
    });
  } catch (error) {
    next(error);
  }
});

/* ----------------------------- Kategoriyalar --------------------------- */

router.put('/menu/categories/:id?', requireAdmin, requireEditableMenu, async (req, res, next) => {
  try {
    const body = req.body || {};
    const id = slugify(req.params.id || body.id || body.name);
    if (!id) return fail(res, 400, 'INVALID_ID', 'Kategoriya nomi yoki ID kerak');
    if (!body.name) return fail(res, 400, 'INVALID_NAME', 'Kategoriya nomi kerak');

    const category = await menuRepo.upsertCategory({
      id,
      name: String(body.name).trim(),
      emoji: body.emoji,
      description: body.description,
      nameRu: body.nameRu,
      nameEn: body.nameEn,
      descriptionRu: body.descriptionRu,
      descriptionEn: body.descriptionEn,
      sortOrder: toInt(body.sortOrder) ?? 99,
      isActive: body.isActive,
    });

    await menuStore.refresh({ seed: false });
    log.info(`Kategoriya saqlandi: ${id}`);
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
});

router.delete('/menu/categories/:id', requireAdmin, requireEditableMenu, async (req, res, next) => {
  try {
    await menuRepo.deleteCategory(req.params.id);
    await menuStore.refresh({ seed: false });
    log.info(`Kategoriya o’chirildi: ${req.params.id}`);
    res.json({ success: true, message: 'Kategoriya o‘chirildi' });
  } catch (error) {
    if (error.code === 'P2025') return fail(res, 404, 'NOT_FOUND', 'Kategoriya topilmadi');
    next(error);
  }
});

/* ------------------------------- Taomlar ------------------------------- */

/**
 * PUT /api/admin/menu/products/:id?
 * Body: { categoryId, name, description, price, imageUrl, isAvailable,
 *         sortOrder, variants: [{ sizeId, label, price, ... }] }
 */
router.put('/menu/products/:id?', requireAdmin, requireEditableMenu, async (req, res, next) => {
  try {
    const body = req.body || {};
    const id = slugify(req.params.id || body.id || body.name);
    const details = [];

    if (!id) details.push({ field: 'name', message: 'Taom nomi yoki ID kerak' });
    if (!body.name) details.push({ field: 'name', message: 'Taom nomi kerak' });
    if (!body.categoryId) details.push({ field: 'categoryId', message: 'Kategoriya tanlanmagan' });

    const variants = Array.isArray(body.variants) ? body.variants : [];
    const hasVariants = variants.length > 0;
    const price = toInt(body.price);

    if (!hasVariants && (price === null || price < 0)) {
      details.push({ field: 'price', message: 'Narx kerak (yoki o‘lchamlar qo‘shing)' });
    }

    const cleanVariants = [];
    variants.forEach((variant, index) => {
      const variantPrice = toInt(variant.price);
      const sizeId = slugify(variant.sizeId || variant.label);
      if (!sizeId) details.push({ field: `variants[${index}].sizeId`, message: 'O‘lcham nomi kerak' });
      if (variantPrice === null || variantPrice < 0) {
        details.push({ field: `variants[${index}].price`, message: 'O‘lcham narxi noto‘g‘ri' });
      }
      if (sizeId && variantPrice !== null && variantPrice >= 0) {
        cleanVariants.push({
          sizeId,
          label: String(variant.label || sizeId).trim(),
          shortLabel: variant.shortLabel || '',
          diameter: variant.diameter || '',
          slices: toInt(variant.slices),
          price: variantPrice,
        });
      }
    });

    if (details.length) return fail(res, 400, 'VALIDATION_ERROR', 'Ma’lumotlar to‘liq emas', details);

    const product = await menuRepo.upsertProduct({
      id,
      categoryId: String(body.categoryId).trim(),
      name: String(body.name).trim(),
      description: body.description,
      nameRu: body.nameRu,
      nameEn: body.nameEn,
      descriptionRu: body.descriptionRu,
      descriptionEn: body.descriptionEn,
      price: hasVariants ? null : price,
      imageUrl: body.imageUrl,
      isAvailable: body.isAvailable,
      sortOrder: toInt(body.sortOrder) ?? 99,
      variants: cleanVariants,
    });

    await menuStore.refresh({ seed: false });
    log.info(`Taom saqlandi: ${id} (${cleanVariants.length} o’lcham)`);
    res.json({ success: true, data: product });
  } catch (error) {
    if (error.code === 'P2003') {
      return fail(res, 400, 'CATEGORY_NOT_FOUND', 'Bunday kategoriya yo‘q');
    }
    next(error);
  }
});

router.delete('/menu/products/:id', requireAdmin, requireEditableMenu, async (req, res, next) => {
  try {
    await menuRepo.deleteProduct(req.params.id);
    await menuStore.refresh({ seed: false });
    log.info(`Taom o’chirildi: ${req.params.id}`);
    res.json({ success: true, message: 'Taom o‘chirildi' });
  } catch (error) {
    if (error.code === 'P2025') return fail(res, 404, 'NOT_FOUND', 'Taom topilmadi');
    next(error);
  }
});

/* -------------------------------- Rasmlar ------------------------------ */

/**
 * POST /api/admin/images
 * Tana: rasm faylining O'ZI (binary), Content-Type: image/jpeg|png|webp|gif|avif
 * Javob: { id, url } — url'ni taomning imageUrl maydoniga yozish mumkin.
 */
router.post(
  '/images',
  requireAdmin,
  requireEditableMenu,
  express.raw({ type: ALLOWED_IMAGE_TYPES, limit: MAX_IMAGE_BYTES }),
  async (req, res, next) => {
    try {
      const mimeType = (req.get('content-type') || '').split(';')[0].trim().toLowerCase();

      if (!ALLOWED_IMAGE_TYPES.includes(mimeType)) {
        return fail(
          res,
          415,
          'UNSUPPORTED_TYPE',
          `Rasm turi qo‘llab-quvvatlanmaydi: ${mimeType || 'noma’lum'}. Ruxsat: JPEG, PNG, WebP, GIF, AVIF`
        );
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return fail(res, 400, 'EMPTY_BODY', 'Rasm fayli bo‘sh');
      }

      const image = await menuRepo.saveImage({ mimeType, data: req.body });
      const url = `/api/images/${image.id}`;

      log.info(`Rasm yuklandi: ${image.id} (${Math.round(image.byteSize / 1024)} KB, ${mimeType})`);
      res.status(201).json({ success: true, data: { ...image, url } });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/images', requireAdmin, requireEditableMenu, async (req, res, next) => {
  try {
    const images = await menuRepo.listImages(toInt(req.query.limit) || 100);
    res.json({
      success: true,
      data: images.map((image) => ({ ...image, url: `/api/images/${image.id}` })),
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/images/:id', requireAdmin, requireEditableMenu, async (req, res, next) => {
  try {
    await menuRepo.deleteImage(req.params.id);
    res.json({ success: true, message: 'Rasm o‘chirildi' });
  } catch (error) {
    if (error.code === 'P2025') return fail(res, 404, 'NOT_FOUND', 'Rasm topilmadi');
    next(error);
  }
});

/* ---------------------------- Menyuni yangilash ------------------------ */

/** POST /api/admin/menu/reload — keshni majburan yangilash. */
router.post('/menu/reload', requireAdmin, async (req, res, next) => {
  try {
    const status = await menuStore.refresh({ seed: true });
    res.json({ success: true, data: menuStore.status(), source: status.source });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
