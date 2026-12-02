#!/usr/bin/env node
'use strict';

/**
 * Mini App'ni (Next.js) statik HTML'ga eksport qilib, backend ichiga ko'chiradi.
 *
 * Natijada bitta Render servisi ham API'ni, ham Mini App'ni beradi:
 *   - alohida hosting (Vercel) shart emas
 *   - CORS muammosi yo'q (bitta domen)
 *   - MINI_APP_URL avtomatik aniqlanadi (RENDER_EXTERNAL_URL)
 *
 * MUHIM: bu qadam yiqilsa ham deploy to'xtamaydi — API va bot ishlashda
 * davom etadi, /health esa miniApp.bundled = false deb ko'rsatadi.
 * Sabab: ishlab turgan botni frontend build'i tufayli o'ldirmaslik.
 *
 * O'tkazib yuborish: MR_FOOD_SKIP_MINI_APP=true
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const BACKEND_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(BACKEND_DIR, '..', 'frontend');
const SOURCE_DIR = path.join(FRONTEND_DIR, 'out');
const TARGET_DIR = path.join(BACKEND_DIR, 'public', 'mini-app');

function log(message) {
  console.log(`[mini-app] ${message}`);
}

/** Yiqilmaydi: muammo bo'lsa sababni aytadi va deploy davom etadi. */
function giveUp(reason) {
  log(`O'TKAZIB YUBORILDI — ${reason}`);
  log('API va Telegram bot normal ishlaydi; Mini App esa tarqatilmaydi.');
  process.exit(0);
}

function run(command, args, cwd, extraEnv) {
  log(`${command} ${args.join(' ')}  (${path.basename(cwd)})`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, ...extraEnv },
  });
  return result.status === 0;
}

function main() {
  if (String(process.env.MR_FOOD_SKIP_MINI_APP || '').toLowerCase() === 'true') {
    giveUp('MR_FOOD_SKIP_MINI_APP=true');
  }

  if (!fs.existsSync(path.join(FRONTEND_DIR, 'package.json'))) {
    giveUp(`frontend papkasi topilmadi: ${FRONTEND_DIR}`);
  }

  // --- 1) Bog'liqliklar ---------------------------------------------------
  const hasLock = fs.existsSync(path.join(FRONTEND_DIR, 'package-lock.json'));
  const installArgs = hasLock
    ? ['ci', '--no-audit', '--no-fund']
    : ['install', '--no-audit', '--no-fund'];

  if (!run('npm', installArgs, FRONTEND_DIR)) {
    // `npm ci` lock fayli mos kelmasa yiqiladi — oddiy install bilan urinamiz
    if (!hasLock || !run('npm', ['install', '--no-audit', '--no-fund'], FRONTEND_DIR)) {
      giveUp('frontend bog’liqliklari o’rnatilmadi');
    }
  }

  // --- 2) Statik eksport --------------------------------------------------
  const buildEnv = {
    MR_FOOD_STATIC_EXPORT: 'true',
    // Mini App API'ni o'z domenidan chaqiradi -> CORS kerak emas
    NEXT_PUBLIC_API_URL: 'same-origin',
    NEXT_TELEMETRY_DISABLED: '1',
  };

  if (!run('npm', ['run', 'build'], FRONTEND_DIR, buildEnv)) {
    giveUp('Next.js build muvaffaqiyatsiz tugadi');
  }

  if (!fs.existsSync(path.join(SOURCE_DIR, 'index.html'))) {
    giveUp(`eksport natijasi topilmadi: ${SOURCE_DIR}/index.html`);
  }

  // --- 3) Backend ichiga ko'chirish --------------------------------------
  fs.rmSync(TARGET_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(TARGET_DIR), { recursive: true });
  fs.cpSync(SOURCE_DIR, TARGET_DIR, { recursive: true });

  const pages = fs
    .readdirSync(TARGET_DIR)
    .filter((name) => name.endsWith('.html'))
    .sort();

  log(`Tayyor: ${TARGET_DIR}`);
  log(`Sahifalar (${pages.length}): ${pages.join(', ')}`);
}

main();
