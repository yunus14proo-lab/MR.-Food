'use strict';

/**
 * Menyu manbasi.
 *
 *   baza bor va to'ldirilgan -> menyu BAZADAN (admin panel orqali tahrirlanadi)
 *   baza yo'q / bo'sh / xato -> `src/data/menu.js` dagi statik menyu
 *
 * menu-service doimo shu yerdan o'qiydi, shuning uchun uning mantig'i
 * manbaga bog'liq emas. Admin o'zgartirish kiritgach `refresh()` chaqiriladi
 * va katalog keshi yangilanadi.
 */

const staticMenu = require('../data/menu');
const menuRepo = require('../repo/menu-repo');
const { createLogger } = require('../utils/logger');

const log = createLogger('menu:store');

const state = {
  categories: staticMenu.RAW_CATEGORIES,
  source: 'static',
  loadedAt: null,
  error: null,
};

/** menu-service keshini tozalaydi (aylanma require'ni oldini olish uchun shu yerda). */
function invalidateCatalog() {
  try {
    require('./menu-service').invalidate();
  } catch {
    /* menu-service hali yuklanmagan bo'lishi mumkin */
  }
}

/**
 * Bazadan o'qiydi; baza bo'sh bo'lsa statik menyuni ko'chiradi (bir marta).
 * Hech qachon xato tashlamaydi — eng yomon holatda statik menyu qoladi.
 */
async function refresh({ seed = true } = {}) {
  if (!menuRepo.isAvailable()) {
    state.categories = staticMenu.RAW_CATEGORIES;
    state.source = 'static';
    state.error = null;
    state.loadedAt = new Date().toISOString();
    invalidateCatalog();
    return state;
  }

  try {
    let raw = await menuRepo.loadRawCategories();

    if (!raw && seed) {
      const result = await menuRepo.seedFromStatic(staticMenu);
      if (result.seeded) raw = await menuRepo.loadRawCategories();
    } else if (raw && seed) {
      // Menyu allaqachon bazada — yetishmayotgan tarjimalarni to'ldiramiz
      const result = await menuRepo.fillMissingTranslations();
      if (result.filled > 0) raw = await menuRepo.loadRawCategories();
    }

    if (raw && raw.length > 0) {
      state.categories = raw;
      state.source = 'database';
      state.error = null;
    } else {
      state.categories = staticMenu.RAW_CATEGORIES;
      state.source = 'static';
      state.error = null;
    }
  } catch (error) {
    // Baza vaqtincha ishlamasa ham menyu ko'rinib tursin
    state.categories = staticMenu.RAW_CATEGORIES;
    state.source = 'static';
    state.error = error.message;
    log.error(`Menyu bazadan o’qilmadi, statik menyuga qaytildi: ${error.message}`);
  }

  state.loadedAt = new Date().toISOString();
  invalidateCatalog();
  return state;
}

function getCategories() {
  return state.categories;
}

function status() {
  return {
    source: state.source,
    loadedAt: state.loadedAt,
    categories: state.categories.length,
    editable: state.source === 'database',
    error: state.error,
  };
}

module.exports = { refresh, getCategories, status };
