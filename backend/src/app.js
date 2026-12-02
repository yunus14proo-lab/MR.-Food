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

const log = createLogger('app');

function buildCorsOptions() {
  if (env.cors.allowAll) {
    log.warn('CORS: barcha domenlarga ruxsat berilgan (CORS_ORIGINS sozlanmagan)');
    return { origin: true, credentials: false };
  }

  log.info(`CORS ruxsat etilgan domenlar: ${env.cors.origins.join(', ')}`);

  return {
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
    credentials: false,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key', 'x-admin-key', 'x-client-source', 'x-telegram-init-data'],
    maxAge: 86_400,
  };
}

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(cors(buildCorsOptions()));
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

  app.get('/', (req, res) => {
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
    });
  });

  app.use('/health', healthRoutes);
  app.use('/api/health', healthRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', orderRoutes);

  // Telegram webhook — sozlangan yo'l (default: /api/telegram/webhook)
  app.use(env.telegram.webhookPath, telegramRoutes);
  // Boshqaruv endpointlari (status / test) doimo shu prefiksda
  app.use('/api/telegram', telegramRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
