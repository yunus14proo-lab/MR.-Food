#!/usr/bin/env node
'use strict';

/**
 * Deploy (Render) uchun baza tayyorlash: Prisma client + migratsiyalar.
 *
 * Nega alohida skript:
 *  1) Neon/Supabase pooler ulanishi orqali `prisma migrate deploy` ishlamaydi
 *     (advisory lock PgBouncer'da qo'llab-quvvatlanmaydi). Shuning uchun
 *     migratsiyalar uchun TO'G'RIDAN-TO'G'RI ulanish kerak.
 *  2) Agar DIRECT_DATABASE_URL berilmagan bo'lsa, Prisma P1012 xatosi bilan
 *     butun build'ni yiqitadi. Bu skript uni DATABASE_URL dan avtomatik
 *     hisoblaydi (Neon'da host nomidan "-pooler" olib tashlanadi).
 *  3) Neon beradigan `channel_binding` parametrini Prisma tushunmaydi —
 *     olib tashlanadi.
 *
 * Natija: Render'da faqat DATABASE_URL ni kiritish kifoya.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function log(message) {
  console.log(`[db-setup] ${message}`);
}

/** Prisma tushunmaydigan parametrlarni olib tashlaydi. */
function sanitizeUrl(raw) {
  const value = String(raw || '').trim().replace(/^["']|["']$/g, '');
  if (!value) return '';

  try {
    const url = new URL(value);
    url.searchParams.delete('channel_binding');
    return url.toString();
  } catch {
    // URL sifatida o'qilmasa — hech bo'lmasa parametrni matn sifatida olib tashlaymiz
    return value.replace(/[?&]channel_binding=[^&]*/g, '');
  }
}

/** Pooler ulanishidan to'g'ridan-to'g'ri ulanishni hosil qiladi. */
function deriveDirectUrl(poolerUrl) {
  try {
    const url = new URL(poolerUrl);
    url.hostname = url.hostname.replace('-pooler', '');
    url.searchParams.delete('pgbouncer');
    url.searchParams.delete('connection_limit');
    return url.toString();
  } catch {
    return poolerUrl;
  }
}

/** Lokal prisma binarini afzal ko'radi, bo'lmasa npx orqali chaqiradi. */
function prismaCommand(args) {
  const isWindows = process.platform === 'win32';
  const local = path.join(__dirname, '..', 'node_modules', '.bin', isWindows ? 'prisma.cmd' : 'prisma');

  if (fs.existsSync(local)) {
    // DIQQAT: Windows'da `shell: true` bilan buyruq cmd.exe ga matn sifatida
    // beriladi. Yo'lda bo'shliq bo'lsa ("C:\AI Dasturlash\..."), u qo'shtirnoqsiz
    // bo'lakka bo'linib ketadi va "C:\AI is not recognized" xatosi chiqadi.
    return { command: isWindows ? `"${local}"` : local, args, shell: isWindows };
  }

  return { command: 'npx', args: ['prisma', ...args], shell: isWindows };
}

function run(args, env) {
  const { command, args: finalArgs, shell } = prismaCommand(args);
  const result = spawnSync(command, finalArgs, { stdio: 'inherit', env, shell });
  return result.status === 0;
}

/**
 * Prisma client generatsiya qilinganmi va sxemadan yangimi?
 * `npm install` dagi postinstall allaqachon bajargan bo'lsa, qayta
 * generatsiya qilish deploy vaqtini bekorga uzaytiradi.
 */
function clientIsFresh() {
  try {
    const clientIndex = path.join(__dirname, '..', 'node_modules', '.prisma', 'client', 'index.js');
    const schema = path.join(__dirname, '..', 'prisma', 'schema.prisma');
    if (!fs.existsSync(clientIndex) || !fs.existsSync(schema)) return false;
    return fs.statSync(clientIndex).mtimeMs >= fs.statSync(schema).mtimeMs;
  } catch {
    return false;
  }
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Neon bepul tarifida baza "uxlab" qolsa birinchi urinish P1001 bilan
 * tushishi mumkin — shuning uchun bir necha marta urinamiz.
 */
function runWithRetry(args, env, attempts = 3) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    if (run(args, env)) return true;
    if (attempt < attempts) {
      const waitMs = attempt * 6000;
      log(`Urinish ${attempt}/${attempts} muvaffaqiyatsiz — ${waitMs / 1000}s dan keyin qayta urinaman...`);
      sleepSync(waitMs);
    }
  }
  return false;
}

function main() {
  const env = { ...process.env };

  const databaseUrl = sanitizeUrl(env.DATABASE_URL || env.POSTGRES_URL);

  // --- DATABASE_URL umuman yo'q: migratsiyasiz davom etamiz ------------------
  if (!databaseUrl) {
    log("DATABASE_URL topilmadi — migratsiyalar o'tkazib yuborildi.");
    log('Server ishga tushadi, lekin zaxira (JSON fayl) saqlovchisida ishlaydi.');
    // directUrl env'i Prisma uchun baribir mavjud bo'lishi kerak (P1012 oldini olish)
    env.DATABASE_URL = env.DATABASE_URL || 'postgresql://user:pass@localhost:5432/placeholder';
    env.DIRECT_DATABASE_URL = env.DATABASE_URL;
    if (!clientIsFresh() && !run(['generate'], env)) {
      log('prisma generate muvaffaqiyatsiz tugadi.');
      process.exit(1);
    }
    return;
  }

  env.DATABASE_URL = databaseUrl;

  const providedDirect = sanitizeUrl(env.DIRECT_DATABASE_URL);
  if (providedDirect) {
    env.DIRECT_DATABASE_URL = providedDirect;
    log('DIRECT_DATABASE_URL env orqali berilgan.');
  } else {
    env.DIRECT_DATABASE_URL = deriveDirectUrl(databaseUrl);
    const changed = env.DIRECT_DATABASE_URL !== databaseUrl;
    log(
      changed
        ? "DIRECT_DATABASE_URL berilmagan — DATABASE_URL dan avtomatik hisoblandi (host'dan '-pooler' olib tashlandi)."
        : 'DIRECT_DATABASE_URL berilmagan — DATABASE_URL ishlatiladi (pooler aniqlanmadi).',
    );
  }

  // --- 1) Prisma client --------------------------------------------------
  // `postinstall` allaqachon generate qilgan bo'lishi mumkin. Deploy vaqtini
  // tejash uchun client sxemadan yangi bo'lsa — qayta generatsiya qilmaymiz.
  if (clientIsFresh()) {
    log('Prisma client allaqachon tayyor (sxemadan yangi) — generate o’tkazib yuborildi.');
  } else {
    log('prisma generate...');
    if (!run(['generate'], env)) {
      log('prisma generate muvaffaqiyatsiz tugadi.');
      process.exit(1);
    }
  }

  // --- 2) Migratsiyalar ---------------------------------------------------
  log('prisma migrate deploy...');
  if (!runWithRetry(['migrate', 'deploy'], env)) {
    log('');
    log('Migratsiyalar bajarilmadi. Tekshiring:');
    log('  1. DATABASE_URL to’g’ri va baza ishlayaptimi (Neon dashboard).');
    log('  2. Satr oxirida ortiqcha probel/tirnoq yo’qmi.');
    log('  3. Neon bepul tarifida baza "uxlab" qolgan bo’lsa, dashboardda uyg’oting.');
    process.exit(1);
  }

  log('Baza tayyor.');
}

main();
