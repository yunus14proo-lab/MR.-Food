'use strict';

const path = require('path');

const express = require('express');
const cors = require('cors');

const { env } = require('./config/env');
const { createLogger } = require('./utils/logger');
const { requestLogger, notFoundHandler, errorHandler } = require('./middleware');

const menuRoutes = require('./routes/menu.routes');
const orderRoutes = require('./routes/orders.routes');
const telegramRoutes = require('./routes/telegram.routes');
const healthRoutes = require('./routes/health.routes');
const imagesRoutes = require('./routes/images.routes');
const adminMenuRoutes = require('./routes/admin-menu.routes');

const log = createLogger('app');

/**
 * So'rov o'zi kelgan domendan kelyaptimi?
 *
 * Mini App API bilan BIR XIL domendan tarqatilganda (Render'ning o'zida)
 * brauzer POST/PUT so'rovlariga ham Origin qo'shadi. Agar u ro'yxatda
 * bo'lmasa, o'z sahifamiz o'z API'siga murojaat qila olmay qoladi —
 * buyurtma yuborish ham, admin panel ham ishlamaydi. Shuning uchun
 * bir xil domen doimo ruxsat etiladi.
 */
function isSameOrigin(req, origin) {
  if (!origin) return false;
  const host = req.headers.host;
  if (!host) return false;
  try {
    const url = new URL(origin);
    if (url.host !== host) return false;
    // Render HTTPS'ni proksi orqali beradi — haqiqiy sxema shu sarlavhada
    const proto = (req.headers['x-forwarded-proto'] || req.protocol || '').split(',')[0].trim();
    return !proto || url.protocol === `${proto}:`;
  } catch {
    return false;
  }
}

function buildCorsOptions() {
  const COMMON = {
    credentials: false,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-api-key',
      'x-admin-key',
      'x-client-source',
      'x-telegram-init-data',
    ],
    maxAge: 86_400,
  };

  if (env.cors.allowAll) {
    log.warn('CORS: barcha domenlarga ruxsat berilgan (CORS_ORIGINS sozlanmagan)');
    return { ...COMMON, origin: true };
  }

  log.info(`CORS ruxsat etilgan domenlar: ${env.cors.origins.join(', ')}`);

  return {
    ...COMMON,
    origin(origin, callback) {
      // Telegram Mini App / mobil ilovalarda Origin header bo'lmasligi mumkin
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (env.cors.origins.includes(normalized)) return callback(null, true);
      // Vercel preview deploylari: *.vercel.app
      if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) return callback(null, true);
      log.warn(`CORS rad etildi: ${origin}`);
      const error = new Error(`CORS: ${origin} domeniga ruxsat yo'q`);
      error.statusCode = 403;
      error.code = 'CORS_NOT_ALLOWED';
      return callback(error);
    },
  };
}

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // cors() ga req ham kerak (bir xil domen tekshiruvi uchun) — delegate shakli
  const corsOptions = buildCorsOptions();
  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (isSameOrigin(req, origin)) {
        return callback(null, { ...corsOptions, origin: true });
      }
      return callback(null, corsOptions);
    })
  );
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: true, limit: '256kb' }));
  app.use(requestLogger);

  // Mahsulot rasmlari: /images/mr-food/<kategoriya>/<mahsulot>.jpg
  app.use(
    '/images',
    express.static(path.join(__dirname, '..', 'public', 'images'), {
      maxAge: '7d',
      fallthrough: true,
    })
  );

  // API haqida ma'lumot. Mini App shu servisdan tarqatilsa "/" uni ochadi,
  // shuning uchun bu ma'lumot doimo /api manzilida ham turadi.
  const apiInfo = (req, res) => {
    res.json({
      success: true,
      service: `${env.brand.name} — Backend API`,
      version: require('../package.json').version,
      endpoints: {
        menu: 'GET /api/menu',
        createOrder: 'POST /api/orders',
        getOrder: 'GET /api/orders/:id',
        updateStatus: 'PATCH /api/orders/:id/status',
        health: 'GET /health',
        telegramWebhook: `POST ${env.telegram.webhookPath}`,
      },
      miniApp: env.miniApp.bundled ? 'GET / (shu servisdan tarqatilmoqda)' : null,
    });
  };

  app.get('/api', apiInfo);
  if (!env.miniApp.bundled) app.get('/', apiInfo);

  app.use('/health', healthRoutes);
  app.use('/api/health', healthRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', orderRoutes);

  // Bazadagi rasmlar (admin panel orqali yuklangan) — ochiq
  app.use('/api/images', imagesRoutes);
  // Menyuni boshqarish — x-api-key bilan himoyalangan
  app.use('/api/admin', adminMenuRoutes);

  // Telegram webhook — sozlangan yo'l (default: /api/telegram/webhook)
  app.use(env.telegram.webhookPath, telegramRoutes);
  // Boshqaruv endpointlari (status / test) doimo shu prefiksda
  app.use('/api/telegram', telegramRoutes);

  // --- Mini App (statik eksport) -----------------------------------------
  // API yo'llaridan KEYIN turadi, shuning uchun ularni hech qachon bosmaydi.
  if (env.miniApp.bundled) {
    // Next.js hash'langan fayllari — uzoq muddatli kesh
    app.use(
      '/_next',
      express.static(path.join(env.miniApp.dir, '_next'), { maxAge: '1y', immutable: true, fallthrough: true })
    );

    // Sahifalar: / -> index.html, /catalog -> catalog.html ...
    // HTML keshlanmaydi: deploydan keyin foydalanuvchi eski sahifani ko'rmasin
    // (ichidagi /_next/... fayllari esa o'zgarmas va uzoq keshlanadi).
    app.use(
      express.static(env.miniApp.dir, {
        extensions: ['html'],
        etag: true,
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
          else res.setHeader('Cache-Control', 'public, max-age=3600');
        },
        fallthrough: true,
      })
    );

    // Qolgan GET so'rovlar (noma'lum yo'l) — Mini App ichidagi navigatsiya uchun
    app.get(/^(?!\/api\/|\/health\b).*/, (req, res, next) => {
      if (req.accepts('html')) {
        return res.sendFile(path.join(env.miniApp.dir, 'index.html'), (err) => (err ? next() : undefined));
      }
      return next();
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
