'use strict';

const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');

const log = createLogger('http');

/** So'rovlarni qisqa log qilish. */
function requestLogger(req, res, next) {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (req.path === '/health' || req.path === '/api/health') return;
    log.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`);
  });
  next();
}

/**
 * Admin kalit tekshiruvi (x-api-key yoki Authorization: Bearer ...).
 * ADMIN_API_KEY sozlanmagan bo'lsa: dev'da ruxsat, production'da rad etiladi.
 */
function requireAdmin(req, res, next) {
  const provided =
    req.get('x-api-key') ||
    req.get('x-admin-key') ||
    (req.get('authorization') || '').replace(/^Bearer\s+/i, '') ||
    req.query.apiKey;

  if (!env.adminApiKey) {
    if (!env.isProd) {
      log.warn('ADMIN_API_KEY sozlanmagan — dev rejimida ruxsat berildi');
      return next();
    }
    return res.status(503).json({
      success: false,
      error: { code: 'ADMIN_KEY_NOT_CONFIGURED', message: 'ADMIN_API_KEY sozlanmagan' },
    });
  }

  if (!provided || provided !== env.adminApiKey) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Ruxsat yo’q — x-api-key noto’g’ri' },
    });
  }

  return next();
}

/** Oddiy xotiradagi rate limiter (buyurtma spamiga qarshi). */
function createRateLimiter({ windowMs = env.rateLimit.windowMs, max = env.rateLimit.max } = {}) {
  const hits = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  }, windowMs).unref?.();

  return function rateLimiter(req, res, next) {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: `Juda ko’p so’rov. ${retryAfter} soniyadan keyin urinib ko’ring.`,
        },
      });
    }

    return next();
  };
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: { code: 'ROUTE_NOT_FOUND', message: `Endpoint topilmadi: ${req.method} ${req.originalUrl}` },
  });
}

/* eslint-disable no-unused-vars */
function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || error.status || 500;

  if (statusCode >= 500) log.error(`${req.method} ${req.originalUrl} — ${error.stack || error.message}`);
  else log.warn(`${req.method} ${req.originalUrl} — ${error.message}`);

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_JSON', message: 'So’rov tanasi JSON formatida emas' },
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: error.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
      message:
        statusCode >= 500 && env.isProd
          ? 'Serverda xatolik yuz berdi. Keyinroq urinib ko’ring.'
          : error.message || 'Xatolik',
      details: error.details && error.details.length > 0 ? error.details : undefined,
    },
  });
}

module.exports = { requestLogger, requireAdmin, createRateLimiter, notFoundHandler, errorHandler };
