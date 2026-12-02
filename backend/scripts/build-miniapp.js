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
// Natija /health orqali ko'rinadi — deploy logini qo'lda o'qish shart bo'lmasin.
const STATUS_FILE = path.join(BACKEND_DIR, 'mini-app-build.json');

function log(message) {
  console.log(`[mini-app] ${message}`);
}

function writeStatus(data) {
  try {
    fs.writeFileSync(
      STATUS_FILE,
      JSON.stringify(
        {
          at: new Date().toISOString(),
          node: process.version,
          platform: process.platform,
          // Render qaysi commitni yuklaganini bilish uchun
          commit: process.env.RENDER_GIT_COMMIT || null,
          branch: process.env.RENDER_GIT_BRANCH || null,
          ...data,
        },
        null,
        2
      )
    );
  } catch (error) {
    log(`Holat fayli yozilmadi: ${error.message}`);
  }
}

/** Yiqilmaydi: muammo bo'lsa sababni aytadi va deploy davom etadi. */
function giveUp(reason, details) {
  writeStatus({ ok: false, reason, ...(details || {}) });
  log(`O'TKAZIB YUBORILDI — ${reason}`);
  log('API va Telegram bot normal ishlaydi; Mini App esa tarqatilmaydi.');
  process.exit(0);
}

let lastRun = null;

function run(command, args, cwd, extraEnv) {
  log(`${command} ${args.join(' ')}  (${path.basename(cwd)})`);
  // Chiqishni ushlab qolamiz, lekin logga ham chiqaramiz: xato matni
  // /health orqali ko'rinsin, deploy logini qo'lda o'qish shart bo'lmasin.
  const result = spawnSync(command, args, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    shell: process.platform === 'win32',
    env: { ...process.env, ...extraEnv },
  });

  const combined = `${result.stdout || ''}${result.stderr || ''}`;
  if (combined) process.stdout.write(combined.endsWith('\n') ? combined : `${combined}\n`);

  lastRun = {
    command: `${command} ${args.join(' ')}`,
    status: result.status,
    // SIGKILL -> xotira yetmagan bo'lishi mumkin (Render bepul tarifi)
    signal: result.signal || null,
    spawnError: result.error ? result.error.message : null,
    // Boshi ham, oxiri ham kerak: xato sarlavhasi boshida, stack esa oxirida
    outputTail: (() => {
      const lines = combined.trim().split('\n');
      if (!lines[0]) return null;
      if (lines.length <= 60) return lines.join('\n').slice(0, 6000);
      return [...lines.slice(0, 30), `... (${lines.length - 50} qator o'tkazildi) ...`, ...lines.slice(-20)]
        .join('\n')
        .slice(0, 6000);
    })(),
  };
  if (result.status !== 0) log(`  -> status: ${result.status}, signal: ${result.signal || 'yo’q'}`);
  return result.status === 0;
}

/**
 * Build muhiti aynan qanday fayllarni ko'ryapti — taxmin qilmaslik uchun.
 * Katta/kichik harf farqi va yetishmayotgan fayllar shu yerda ko'rinadi.
 */
function listComponents() {
  const base = path.join(FRONTEND_DIR, 'src', 'components');
  const out = {};
  try {
    for (const dir of fs.readdirSync(base, { withFileTypes: true })) {
      out[dir.name] = dir.isDirectory() ? fs.readdirSync(path.join(base, dir.name)).sort() : '(fayl)';
    }
  } catch (error) {
    return `o'qib bo'lmadi (${base}): ${error.message}`;
  }
  return out;
}

/**
 * Barcha `@/...` importlarni build muhitining O'ZIDA tekshiradi.
 * Linux katta/kichik harfga sezgir — Windows'da sezilmaydigan nomuvofiqlik
 * shu yerda ko'rinadi. Faqat muammolar qaytariladi.
 */
function checkAliasImports() {
  const srcDir = path.join(FRONTEND_DIR, 'src');
  const extensions = ['', '.ts', '.tsx', '.js', '.jsx', '.json', '.css', '/index.ts', '/index.tsx', '/index.js'];
  const problems = [];
  let checked = 0;

  const exactExists = (target) => {
    try {
      return fs.readdirSync(path.dirname(target)).includes(path.basename(target));
    } catch {
      return false;
    }
  };

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const code = fs.readFileSync(full, 'utf8');
        for (const match of code.matchAll(/(?:from|import)\s*\(?\s*['"](@\/[^'"]+)['"]/g)) {
          checked += 1;
          const target = path.join(srcDir, match[1].slice(2));
          if (!extensions.some((ext) => exactExists(target + ext))) {
            problems.push({ file: path.relative(FRONTEND_DIR, full), spec: match[1] });
          }
        }
      }
    }
  };

  try {
    walk(srcDir);
  } catch (error) {
    return { error: error.message };
  }
  return { checked, problems: problems.slice(0, 20) };
}

/** Yaqinda muvaffaqiyatli yig'ilganmi? (bir deployda ikki marta yugurmaslik uchun) */
function alreadyFresh() {
  try {
    if (!fs.existsSync(path.join(TARGET_DIR, 'index.html'))) return false;
    const status = JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8'));
    if (!status.ok) return false;
    return Date.now() - new Date(status.at).getTime() < 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function main() {
  // `--only-render` — faqat Render muhitida ishlaydi (postinstall orqali chaqiriladi).
  if (process.argv.includes('--only-render') && String(process.env.RENDER || '') !== 'true') {
    return;
  }

  if (String(process.env.MR_FOOD_SKIP_MINI_APP || '').toLowerCase() === 'true') {
    giveUp('MR_FOOD_SKIP_MINI_APP=true');
  }

  if (alreadyFresh()) {
    log('Allaqachon yig’ilgan — qayta yig’ilmaydi.');
    return;
  }

  if (!fs.existsSync(path.join(FRONTEND_DIR, 'package.json'))) {
    let parentListing;
    try {
      parentListing = fs.readdirSync(path.join(BACKEND_DIR, '..')).slice(0, 25);
    } catch (error) {
      parentListing = `o'qib bo'lmadi: ${error.message}`;
    }
    giveUp('frontend papkasi topilmadi', { frontendDir: FRONTEND_DIR, parentListing });
  }

  // --- 1) Bog'liqliklar ---------------------------------------------------
  /**
   * DIQQAT: Render'da NODE_ENV=production bo'lgani uchun npm devDependencies'ni
   * O'TKAZIB YUBORADI. Frontend'ning build vositalari (tailwindcss, postcss,
   * autoprefixer, typescript) aynan devDependencies'da — ularsiz:
   *   - typescript yo'q  -> Next tsconfig'dagi `paths` ni o'qimaydi ("@/..." topilmaydi)
   *   - tailwindcss yo'q -> globals.css yiqiladi
   * Shuning uchun `--include=dev` majburiy.
   */
  const installFlags = ['--include=dev', '--no-audit', '--no-fund', '--prefer-offline'];
  const installEnv = { NODE_ENV: 'development', npm_config_include: 'dev', npm_config_omit: '' };

  const hasLock = fs.existsSync(path.join(FRONTEND_DIR, 'package-lock.json'));
  const installArgs = hasLock ? ['ci', ...installFlags] : ['install', ...installFlags];

  if (!run('npm', installArgs, FRONTEND_DIR, installEnv)) {
    // `npm ci` lock fayli mos kelmasa yiqiladi — oddiy install bilan urinamiz
    if (!hasLock || !run('npm', ['install', ...installFlags], FRONTEND_DIR, installEnv)) {
      giveUp('frontend bog’liqliklari o’rnatilmadi', { lastRun });
    }
  }

  // O'rnatilganini tasdiqlaymiz — aks holda xato CSS/alias xatosi bo'lib ko'rinadi
  const required = ['tailwindcss', 'postcss', 'autoprefixer', 'typescript', 'next'];
  const missing = required.filter((name) => !fs.existsSync(path.join(FRONTEND_DIR, 'node_modules', name)));
  if (missing.length) {
    giveUp('build vositalari o’rnatilmadi (devDependencies)', { missing, lastRun });
  }
  log(`Build vositalari joyida: ${required.join(', ')}`);

  // --- 2) Statik eksport --------------------------------------------------
  const buildEnv = {
    MR_FOOD_STATIC_EXPORT: 'true',
    // Mini App API'ni o'z domenidan chaqiradi -> CORS kerak emas
    NEXT_PUBLIC_API_URL: 'same-origin',
    NEXT_TELEMETRY_DISABLED: '1',
  };

  if (!run('npm', ['run', 'build'], FRONTEND_DIR, buildEnv)) {
    // Build yiqilsa — Render aynan qanday fayllarni ko'rayotganini yozib qo'yamiz
    giveUp('Next.js build muvaffaqiyatsiz tugadi', {
      lastRun,
      imports: checkAliasImports(),
      seen: listComponents(),
    });
  }

  if (!fs.existsSync(path.join(SOURCE_DIR, 'index.html'))) {
    giveUp('eksport natijasi topilmadi', { sourceDir: SOURCE_DIR, lastRun });
  }

  // --- 3) Backend ichiga ko'chirish --------------------------------------
  fs.rmSync(TARGET_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(TARGET_DIR), { recursive: true });
  fs.cpSync(SOURCE_DIR, TARGET_DIR, { recursive: true });

  const pages = fs
    .readdirSync(TARGET_DIR)
    .filter((name) => name.endsWith('.html'))
    .sort();

  writeStatus({ ok: true, reason: null, pages, targetDir: TARGET_DIR });
  log(`Tayyor: ${TARGET_DIR}`);
  log(`Sahifalar (${pages.length}): ${pages.join(', ')}`);
}

main();
