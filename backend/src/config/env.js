'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

require('dotenv').config();

/** Bir nechta env nom (fallback) ichidan birinchi to'ldirilganini oladi. */
function pick(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
  }
  return '';
}

function toBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on', 'ha'].includes(String(value).trim().toLowerCase());
}

function toInt(value, fallback = 0) {
  const n = Number.parseInt(String(value ?? '').trim(), 10);
  return Number.isFinite(n) ? n : fallback;
}

function isHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeBaseUrl(value) {
  if (!value) return '';
  let url = value.trim();
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  return url.replace(/\/+$/, '');
}

const NODE_ENV = pick('NODE_ENV') || 'development';
const IS_PROD = NODE_ENV === 'production';

// --- Servisning tashqi manzili -------------------------------------------
// Render buni RENDER_EXTERNAL_URL orqali avtomatik beradi.
const publicBaseUrl = normalizeBaseUrl(
  pick('WEBHOOK_URL', 'TELEGRAM_WEBHOOK_URL', 'MR_FOOD_WEBHOOK_URL', 'PUBLIC_URL', 'RENDER_EXTERNAL_URL', 'BASE_URL', 'APP_URL')
);

// --- Mini App URL ---------------------------------------------------------
const MINI_APP_URL_FALLBACK = 'https://[MR_FOOD_VERCEL_URL]';

// Statik eksport qilingan Mini App shu papkada bo'ladi (build paytida ko'chiriladi).
const miniAppDistDir = path.join(__dirname, '..', '..', 'public', 'mini-app');
const miniAppBundled = fs.existsSync(path.join(miniAppDistDir, 'index.html'));

/**
 * To'ldirilmagan yoki namunaviy qiymatlarni "yo'q" deb hisoblaymiz, aks holda
 * Telegram tugmasi example.com ga olib boradi va buni darhol sezish qiyin.
 */
const PLACEHOLDER_HOSTS = new Set(['example.com', 'www.example.com', 'example.org', 'localhost', '127.0.0.1']);
function isPlaceholderUrl(value) {
  if (!value) return true;
  if (/[[\]{}<>\s]/.test(value)) return true;
  try {
    return PLACEHOLDER_HOSTS.has(new URL(value).hostname.toLowerCase());
  } catch {
    return true;
  }
}

const miniAppUrlFromEnv = normalizeBaseUrl(
  pick('MINI_APP_URL', 'WEB_APP_URL', 'MR_FOOD_MINI_APP_URL', 'MR_FOOD_WEB_APP_URL', 'FRONTEND_URL', 'PUBLIC_WEB_APP_URL')
);

let miniAppUrl;
let miniAppUrlSource;
if (!isPlaceholderUrl(miniAppUrlFromEnv)) {
  miniAppUrl = miniAppUrlFromEnv;
  miniAppUrlSource = 'env';
} else if (miniAppBundled && isHttpsUrl(publicBaseUrl)) {
  // Mini App shu servisning o'zidan tarqatilmoqda — alohida hosting kerak emas.
  miniAppUrl = publicBaseUrl;
  miniAppUrlSource = 'self';
} else {
  miniAppUrl = miniAppUrlFromEnv || normalizeBaseUrl(MINI_APP_URL_FALLBACK);
  miniAppUrlSource = 'none';
}

// Telegram web_app tugmasi faqat haqiqiy HTTPS manzil bilan ishlaydi.
const miniAppUrlIsValid = isHttpsUrl(miniAppUrl) && !isPlaceholderUrl(miniAppUrl);

// --- Telegram -------------------------------------------------------------
const botToken = pick('TELEGRAM_BOT_TOKEN', 'BOT_TOKEN', 'MR_FOOD_BOT_TOKEN', 'TELEGRAM_TOKEN');
const kitchenChatId = pick(
  'MR_FOOD_KITCHEN_CHAT_ID',
  'KITCHEN_CHAT_ID',
  'MR_FOOD_GROUP_CHAT_ID',
  'TELEGRAM_GROUP_ID',
  'TELEGRAM_GROUP_CHAT_ID',
  'TELEGRAM_CHAT_ID',
  'GROUP_CHAT_ID'
);
const kitchenThreadId = pick('MR_FOOD_KITCHEN_THREAD_ID', 'KITCHEN_THREAD_ID', 'TELEGRAM_MESSAGE_THREAD_ID');

const webhookBaseUrl = publicBaseUrl;
let webhookPath = pick('TELEGRAM_WEBHOOK_PATH', 'WEBHOOK_PATH') || '/api/telegram/webhook';
if (!webhookPath.startsWith('/')) webhookPath = `/${webhookPath}`;

/**
 * Telegram `secret_token` uchun faqat A-Z a-z 0-9 _ - belgilariga ruxsat beradi
 * (1-256 ta). Render'ning `generateValue: true` qiymati esa base64 bo'lishi
 * mumkin (+ / =) — bunday token bilan setWebhook rad etiladi va bot polling'ga
 * tushib qoladi. Shuning uchun noto'g'ri belgilar bo'lsa, qiymatni barqaror
 * (deterministik) hex ko'rinishga aylantiramiz.
 */
const TELEGRAM_SECRET_RE = /^[A-Za-z0-9_-]{1,256}$/;
const webhookSecretRaw = pick('TELEGRAM_WEBHOOK_SECRET', 'WEBHOOK_SECRET');
let webhookSecretWasFixed = false;
let webhookSecret;
if (!webhookSecretRaw) {
  webhookSecret = crypto.randomBytes(16).toString('hex');
} else if (TELEGRAM_SECRET_RE.test(webhookSecretRaw) && webhookSecretRaw.length >= 8) {
  webhookSecret = webhookSecretRaw;
} else {
  webhookSecret = crypto.createHash('sha256').update(webhookSecretRaw).digest('hex');
  webhookSecretWasFixed = true;
}

const botModeRaw = (pick('BOT_MODE', 'TELEGRAM_BOT_MODE') || 'auto').toLowerCase();
const allowedModes = ['auto', 'webhook', 'polling', 'off', 'none', 'disabled'];
const botModeInput = allowedModes.includes(botModeRaw) ? botModeRaw : 'auto';

let botMode;
if (!botToken) {
  botMode = 'off';
} else if (['off', 'none', 'disabled'].includes(botModeInput)) {
  botMode = 'off';
} else if (botModeInput === 'auto') {
  // Render'da RENDER_EXTERNAL_URL avtomatik mavjud -> webhook, aks holda polling.
  botMode = isHttpsUrl(webhookBaseUrl) ? 'webhook' : 'polling';
} else if (botModeInput === 'webhook' && !isHttpsUrl(webhookBaseUrl)) {
  // webhook so'ralgan, lekin manzil yo'q -> konflikt bo'lmasligi uchun polling'ga tushamiz.
  botMode = 'polling';
} else {
  botMode = botModeInput;
}

// --- CORS -----------------------------------------------------------------
const corsOriginsRaw = pick('CORS_ORIGINS', 'CORS_ORIGIN', 'ALLOWED_ORIGINS', 'FRONTEND_ORIGINS');
const corsOrigins = corsOriginsRaw
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);
if (miniAppUrlIsValid && !corsOrigins.includes(miniAppUrl)) corsOrigins.push(miniAppUrl);
const corsAllowAll = toBool(pick('CORS_ALLOW_ALL'), corsOrigins.length === 0);

// --- Baza -----------------------------------------------------------------
/** Prisma tushunmaydigan parametrlarni (channel_binding) olib tashlaydi. */
function sanitizeDbUrl(value) {
  if (!value) return '';
  const trimmed = value.trim().replace(/^["']|["']$/g, '');
  try {
    const url = new URL(trimmed);
    url.searchParams.delete('channel_binding');
    return url.toString();
  } catch {
    return trimmed.replace(/[?&]channel_binding=[^&]*/g, '');
  }
}

/** Pooler ulanishidan to'g'ridan-to'g'ri ulanishni hosil qiladi (Neon). */
function deriveDirectDbUrl(value) {
  try {
    const url = new URL(value);
    url.hostname = url.hostname.replace('-pooler', '');
    url.searchParams.delete('pgbouncer');
    url.searchParams.delete('connection_limit');
    return url.toString();
  } catch {
    return value;
  }
}

/**
 * Neon/Supabase pooler (PgBouncer) bilan ishlashda Prisma'ga buni aytish kerak:
 *   pgbouncer=true     -> prepared statement'lar o'chadi (PgBouncer ularni
 *                         transaction rejimida qo'llab-quvvatlamaydi)
 *   connection_limit   -> bepul tarifda ulanishlar kam; 9 (default) ko'p
 *   pool_timeout       -> Neon "uyqudan" uyg'onayotganda navbat uzilmasin
 * Aks holda yuk ortganda "Timed out fetching a new connection" xatosi chiqadi.
 */
function tunePoolerUrl(value) {
  if (!value) return value;
  try {
    const url = new URL(value);
    if (!url.hostname.includes('-pooler')) return value;
    if (!url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer', 'true');
    if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '5');
    if (!url.searchParams.has('pool_timeout')) url.searchParams.set('pool_timeout', '30');
    return url.toString();
  } catch {
    return value;
  }
}

const databaseUrl = tunePoolerUrl(sanitizeDbUrl(pick('DATABASE_URL', 'POSTGRES_URL', 'POSTGRESQL_URL')));

// Prisma schema'dagi `directUrl = env("DIRECT_DATABASE_URL")` bo'sh bo'lsa
// P1012 xatosi beradi — shuning uchun qiymatni shu yerda kafolatlaymiz.
if (databaseUrl) {
  process.env.DATABASE_URL = databaseUrl;
  const directUrl = sanitizeDbUrl(pick('DIRECT_DATABASE_URL', 'DIRECT_URL'));
  process.env.DIRECT_DATABASE_URL = directUrl || deriveDirectDbUrl(databaseUrl);
}
const dataDir = path.resolve(pick('DATA_DIR') || path.join(__dirname, '..', '..', 'data'));

const env = {
  nodeEnv: NODE_ENV,
  isProd: IS_PROD,
  port: toInt(pick('PORT'), 3000),
  host: pick('HOST') || '0.0.0.0',

  miniAppUrl,
  miniAppUrlIsValid,
  miniAppUrlIsFallback: miniAppUrl === normalizeBaseUrl(MINI_APP_URL_FALLBACK),
  // 'env' — qo'lda berilgan | 'self' — shu servisdan tarqatilmoqda | 'none' — yo'q
  miniAppUrlSource,
  miniApp: {
    bundled: miniAppBundled,
    dir: miniAppDistDir,
    // build-miniapp.js shu faylga natijani yozadi (/health orqali ko'rinadi)
    statusFile: path.join(__dirname, '..', '..', 'mini-app-build.json'),
  },
  publicBaseUrl,

  telegram: {
    botToken,
    hasBotToken: Boolean(botToken),
    kitchenChatId,
    hasKitchenChat: Boolean(kitchenChatId),
    kitchenThreadId: kitchenThreadId ? toInt(kitchenThreadId, 0) || undefined : undefined,
    mode: botMode,
    modeInput: botModeInput,
    webhookBaseUrl,
    webhookPath,
    webhookUrl: isHttpsUrl(webhookBaseUrl) ? `${webhookBaseUrl}${webhookPath}` : '',
    webhookSecret,
    // Diagnostika: qiymatning o'zi emas, faqat tuzatilgan-tuzatilmagani
    webhookSecretWasFixed,
    apiBase: `https://api.telegram.org`,
    pollingTimeout: toInt(pick('TELEGRAM_POLLING_TIMEOUT'), 30),
    requireInitData: toBool(pick('REQUIRE_TELEGRAM_INIT_DATA'), false),
    // Guruhdan tashqari holat o'zgartirishga ruxsat etilgan Telegram ID'lar
    adminIds: pick('MR_FOOD_ADMIN_IDS', 'TELEGRAM_ADMIN_IDS', 'ADMIN_TELEGRAM_IDS')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  },

  database: {
    url: databaseUrl,
    hasUrl: Boolean(databaseUrl),
    dataDir,
  },

  cors: {
    origins: corsOrigins,
    allowAll: corsAllowAll,
  },

  adminApiKey: pick('ADMIN_API_KEY', 'MR_FOOD_ADMIN_KEY', 'ADMIN_KEY'),

  brand: {
    name: pick('MR_FOOD_BRAND_NAME', 'BRAND_NAME') || 'MR. FooD',
    phone: pick('MR_FOOD_PHONE', 'SUPPORT_PHONE'),
    workHours: pick('MR_FOOD_WORK_HOURS') || '09:00 - 23:00',
    currency: pick('MR_FOOD_CURRENCY') || "so'm",
    imageBaseUrl: normalizeBaseUrl(pick('IMAGE_BASE_URL', 'ASSET_BASE_URL')),
  },

  delivery: {
    // Yetkazib berish narxi: buyurtma summasi `freeFrom` dan kam bo'lsa `fee`,
    // aks holda BEPUL. Bitta joyda belgilanadi — menyu, savat, buyurtma va
    // Telegram xabarlari shu qiymatlardan foydalanadi.
    fee: toInt(pick('MR_FOOD_DELIVERY_FEE', 'DELIVERY_FEE'), 5000),
    freeFrom: toInt(pick('MR_FOOD_FREE_DELIVERY_FROM', 'FREE_DELIVERY_FROM'), 100_000),
    minOrderAmount: toInt(pick('MR_FOOD_MIN_ORDER_AMOUNT', 'MIN_ORDER_AMOUNT'), 0),
  },

  rateLimit: {
    windowMs: toInt(pick('ORDER_RATE_LIMIT_WINDOW_MS'), 60_000),
    max: toInt(pick('ORDER_RATE_LIMIT_MAX'), 12),
  },
};

module.exports = { env, pick, toBool, toInt, isHttpsUrl, normalizeBaseUrl };
