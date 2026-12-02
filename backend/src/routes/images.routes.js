'use strict';

/**
 * GET /api/images/:id — bazadagi rasmni qaytaradi.
 *
 * Rasmlar fayl tizimida emas, bazada saqlanadi: Render bepul tarifida
 * servis qayta ishga tushganda disk tozalanadi, baza esa saqlanib qoladi.
 * Shuning uchun rasmlar deploy'dan keyin ham yo'qolmaydi.
 */

const express = require('express');

const menuRepo = require('../repo/menu-repo');

const router = express.Router();

router.get('/:id', async (req, res, next) => {
  try {
    const image = await menuRepo.findImage(String(req.params.id || '').trim());

    if (!image) {
      return res.status(404).json({
        success: false,
        error: { code: 'IMAGE_NOT_FOUND', message: 'Rasm topilmadi' },
      });
    }

    const body = Buffer.from(image.data);
    const etag = `"${image.id}"`;

    // Rasm o'zgarmaydi (yangisi yangi id oladi) — uzoq muddatli kesh
    res.set({
      'Content-Type': image.mimeType,
      'Content-Length': String(body.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: etag,
    });

    if (req.get('if-none-match') === etag) return res.status(304).end();

    return res.send(body);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
