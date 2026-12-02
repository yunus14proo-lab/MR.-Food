'use strict';

/**
 * Menyu uchun saqlash qatlami (PostgreSQL).
 *
 * Menyu BAZADA turadi va admin panel orqali tahrirlanadi. Baza bo'lmasa yoki
 * bo'sh bo'lsa — chaqiruvchi `src/data/menu.js` dagi statik menyuga qaytadi.
 * Rasmlar ham bazada (Bytes) saqlanadi: Render qayta ishga tushganda fayl
 * tizimi tozalanadi, baza esa saqlanib qoladi.
 */

const { createLogger } = require('../utils/logger');

const log = createLogger('repo:menu');

function db() {
  try {
    const prismaRepo = require('./prisma-repo');
    return prismaRepo.client ? prismaRepo.client() : null;
  } catch {
    return null;
  }
}

/** Baza menyu uchun ishlatish mumkinmi? */
function isAvailable() {
  return Boolean(db());
}

/* ------------------------------- O'qish -------------------------------- */

/**
 * Menyuni `src/data/menu.js` dagi RAW_CATEGORIES shaklida qaytaradi,
 * shunda menu-service'ning mantig'i o'zgarishsiz qoladi.
 */
async function loadRawCategories() {
  const prisma = db();
  if (!prisma) return null;

  const categories = await prisma.menuCategory.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      products: {
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { variants: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
      },
    },
  });

  if (categories.length === 0) return null;

  return categories
    .filter((category) => category.isActive)
    .map((category) => ({
      id: category.id,
      name: category.name,
      emoji: category.emoji || '',
      description: category.description || '',
      sortOrder: category.sortOrder,
      // O'lchamlar mahsulot variantlaridan olinadi
      sizes: null,
      items: category.products.map((product) => {
        const hasVariants = product.variants.length > 0;
        return {
          id: product.id,
          name: product.name,
          description: product.description || '',
          price: hasVariants ? undefined : product.price,
          prices: hasVariants ? product.variants.map((v) => v.price) : undefined,
          sizes: hasVariants
            ? product.variants.map((v) => ({
                id: v.sizeId,
                label: v.label,
                shortLabel: v.shortLabel || '',
                diameter: v.diameter || '',
                slices: v.slices || undefined,
              }))
            : undefined,
          imageUrl: product.imageUrl || undefined,
          isAvailable: product.isAvailable,
          sortOrder: product.sortOrder,
        };
      }),
    }));
}

/** Admin panel uchun — faol/nofaolidan qat'i nazar hammasi. */
async function loadForAdmin() {
  const prisma = db();
  if (!prisma) return null;

  return prisma.menuCategory.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      products: {
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { variants: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
      },
    },
  });
}

/* -------------------------------- Seed --------------------------------- */

/**
 * Baza bo'sh bo'lsa — statik menyuni ko'chiradi. Idempotent: mavjud
 * yozuvlarga tegmaydi, shuning uchun admin o'zgartirishlari yo'qolmaydi.
 */
async function seedFromStatic(staticMenu) {
  const prisma = db();
  if (!prisma) return { seeded: false, reason: 'baza yo’q' };

  const existing = await prisma.menuCategory.count();
  if (existing > 0) return { seeded: false, reason: 'menyu allaqachon bazada' };

  const { RAW_CATEGORIES, PIZZA_SIZES } = staticMenu;

  // DIQQAT: har bir yozuv uchun alohida so'rov yuborilsa, Neon pooler'ining
  // ulanish hovuzi to'lib qoladi ("Timed out fetching a new connection").
  // Shuning uchun uchta TO'PLAMLI insert qilamiz.
  const categoryRows = [];
  const productRows = [];
  const variantRows = [];

  for (const category of RAW_CATEGORIES) {
    categoryRows.push({
      id: category.id,
      name: category.name,
      emoji: category.emoji || '',
      description: category.description || '',
      sortOrder: category.sortOrder === undefined ? 99 : category.sortOrder,
    });

    category.items.forEach((item, index) => {
      const hasSizes = Array.isArray(item.prices) && item.prices.length > 0;
      const sizes = category.sizes || PIZZA_SIZES;

      productRows.push({
        id: item.id,
        categoryId: category.id,
        name: item.name,
        description: item.description || '',
        price: hasSizes ? null : item.price,
        isAvailable: item.isAvailable !== false,
        sortOrder: index + 1,
      });

      if (hasSizes) {
        item.prices.forEach((price, i) => {
          const size = sizes[i] || { id: `size-${i + 1}`, label: `#${i + 1}` };
          variantRows.push({
            productId: item.id,
            sizeId: size.id,
            label: size.label,
            shortLabel: size.shortLabel || '',
            diameter: size.diameter || '',
            slices: size.slices || null,
            price,
            sortOrder: i,
          });
        });
      }
    });
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.menuCategory.createMany({ data: categoryRows, skipDuplicates: true });
      await tx.menuProduct.createMany({ data: productRows, skipDuplicates: true });
      if (variantRows.length) await tx.menuVariant.createMany({ data: variantRows, skipDuplicates: true });
    },
    { timeout: 30_000, maxWait: 15_000 }
  );

  log.info(
    `Statik menyu bazaga ko’chirildi: ${categoryRows.length} kategoriya, ` +
      `${productRows.length} mahsulot, ${variantRows.length} o’lcham`
  );
  return { seeded: true, categories: categoryRows.length, products: productRows.length };
}

/* ------------------------------ Yozish (admin) ------------------------- */

async function upsertCategory(data) {
  const prisma = db();
  const payload = {
    name: data.name,
    emoji: data.emoji || '',
    description: data.description || '',
    sortOrder: data.sortOrder === undefined ? 99 : data.sortOrder,
    isActive: data.isActive !== false,
  };
  return prisma.menuCategory.upsert({
    where: { id: data.id },
    create: { id: data.id, ...payload },
    update: payload,
  });
}

async function deleteCategory(id) {
  const prisma = db();
  return prisma.menuCategory.delete({ where: { id } });
}

async function upsertProduct(data) {
  const prisma = db();
  const hasVariants = Array.isArray(data.variants) && data.variants.length > 0;

  const payload = {
    categoryId: data.categoryId,
    name: data.name,
    description: data.description || '',
    price: hasVariants ? null : data.price,
    imageUrl: data.imageUrl === undefined ? undefined : data.imageUrl || null,
    isAvailable: data.isAvailable !== false,
    sortOrder: data.sortOrder === undefined ? 99 : data.sortOrder,
  };

  return prisma.$transaction(async (tx) => {
    const product = await tx.menuProduct.upsert({
      where: { id: data.id },
      create: { id: data.id, ...payload, imageUrl: data.imageUrl || null },
      update: payload,
    });

    if (Array.isArray(data.variants)) {
      await tx.menuVariant.deleteMany({ where: { productId: product.id } });
      if (hasVariants) {
        await tx.menuVariant.createMany({
          data: data.variants.map((variant, index) => ({
            productId: product.id,
            sizeId: variant.sizeId,
            label: variant.label,
            shortLabel: variant.shortLabel || '',
            diameter: variant.diameter || '',
            slices: variant.slices || null,
            price: variant.price,
            sortOrder: index,
          })),
        });
      }
    }

    return tx.menuProduct.findUnique({ where: { id: product.id }, include: { variants: true } });
  });
}

async function deleteProduct(id) {
  const prisma = db();
  return prisma.menuProduct.delete({ where: { id } });
}

/* -------------------------------- Rasmlar ------------------------------ */

async function saveImage({ mimeType, data, width, height }) {
  const prisma = db();
  return prisma.menuImage.create({
    data: { mimeType, byteSize: data.length, width: width || null, height: height || null, data },
    select: { id: true, mimeType: true, byteSize: true, createdAt: true },
  });
}

async function findImage(id) {
  const prisma = db();
  if (!prisma) return null;
  return prisma.menuImage.findUnique({ where: { id } });
}

async function listImages(limit = 100) {
  const prisma = db();
  return prisma.menuImage.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { id: true, mimeType: true, byteSize: true, createdAt: true },
  });
}

async function deleteImage(id) {
  const prisma = db();
  return prisma.menuImage.delete({ where: { id } });
}

module.exports = {
  isAvailable,
  loadRawCategories,
  loadForAdmin,
  seedFromStatic,
  upsertCategory,
  deleteCategory,
  upsertProduct,
  deleteProduct,
  saveImage,
  findImage,
  listImages,
  deleteImage,
};
