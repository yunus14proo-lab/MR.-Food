'use strict';

/**
 * MR. FooD — backend kirish nuqtasi.
 *
 * Ishga tushish tartibi:
 *   1) Saqlash qatlami (PostgreSQL/Prisma yoki zaxira JSON)
 *   2) HTTP server (Render PORT'ni o'zi beradi)
 *   3) Telegram bot (webhook yoki polling — BOT_MODE'ga qarab)
 *
 * Hech bir qadam serverni butunlay to'xtatib qo'ymaydi: bot yoki guruh
 * sozlanmagan bo'lsa ham REST API ishlashda davom etadi.
 */

const { env } = require('./config/env');
const { createLogger } = require('./utils/logger');
const { createApp } = require('./app');
const repo = require('./repo');
const menuStore = require('./lib/menu-store');
const bot = require('./telegram/bot');
const kitchen = require('./telegram/kitchen');

const log = createLogger('server');

function printStartupSummary(repoInfo, botInfo) {
  const lines = [
    '',
    '==================================================',
    `  ${env.brand.name} — Backend ishga tushdi`,
    '==================================================',
    `  Muhit        : ${env.nodeEnv}`,
    `  Port         : ${env.port}`,
    `  Baza         : ${repoInfo.driver === 'prisma' ? 'PostgreSQL (Prisma)' : `JSON fayl (${repoInfo.path})`}`,
    `  Mini App URL : ${env.miniAppUrl}${env.miniAppUrlIsValid ? '' : '  <-- HALI SOZLANMAGAN'}`,
    `  Mini App     : ${
      env.miniApp.bundled
        ? env.miniAppUrlSource === 'self'
          ? "shu servisdan tarqatilmoqda (/)"
          : 'shu servisda bor, lekin MINI_APP_URL boshqa manzilni ko’rsatmoqda'
        : 'tarqatilmayapti (faqat API)'
    }`,
    `  Bot          : ${botInfo.ok ? `@${botInfo.username} (${botInfo.mode})` : `o'chirilgan (${botInfo.mode})`}`,
    `  Oshxona guruh: ${
      env.telegram.hasKitchenChat ? env.telegram.kitchenChatId : "ULANMAGAN (MR_FOOD_KITCHEN_CHAT_ID bo'sh)"
    }`,
    `  Yetkazish    : ${env.delivery.fee === 0 ? "Bo'ston ichida BEPUL" : `${env.delivery.fee} so'm`}`,
    '==================================================',
    '',
  ];
  console.log(lines.join('\n'));
}

async function main() {
  // 1) Saqlash qatlami
  const repoInfo = await repo.initRepo();

  // 1.5) Menyu: bazadan o'qiladi, baza bo'sh bo'lsa statik menyu ko'chiriladi.
  //      Xato bo'lsa ham server to'xtamaydi — statik menyu bilan ishlayveradi.
  const menuInfo = await menuStore.refresh();
  log.info(`Menyu manbasi: ${menuInfo.source}${menuInfo.error ? ` (xato: ${menuInfo.error})` : ''}`);

  // 2) HTTP server
  const app = createApp();
  const server = app.listen(env.port, env.host, () => {
    log.info(`HTTP server tinglayapti: http://${env.host}:${env.port}`);
  });

  server.on('error', (error) => {
    log.error(`HTTP server xatosi: ${error.message}`);
    process.exit(1);
  });

  // 3) Telegram bot (xatolik bo'lsa ham server ishlaydi)
  let botInfo = { ok: false, mode: 'off' };
  try {
    botInfo = await bot.startBot();
  } catch (error) {
    log.error(`Bot ishga tushmadi: ${error.message} — REST API ishlashda davom etadi`);
  }

  const availability = kitchen.kitchenAvailability();
  if (!availability.ready) {
    log.warn(
      `Oshxona guruhi ulanmagan: ${availability.reason}. ` +
        'Buyurtmalar bazaga saqlanadi, guruhga yuborish "pending" holatida qoladi.'
    );
  }

  printStartupSummary(repoInfo, botInfo);

  // Graceful shutdown
  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info(`${signal} signali — server to’xtatilmoqda...`);

    server.close(() => log.info('HTTP server yopildi'));

    try {
      await bot.stopBot();
      await repo.disconnect();
    } catch (error) {
      log.warn(`To’xtatishda xato: ${error.message}`);
    }

    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    log.error(`Ushlanmagan promise rad etilishi: ${reason?.message || reason}`);
  });
  process.on('uncaughtException', (error) => {
    log.error(`Ushlanmagan xatolik: ${error.stack || error.message}`);
  });
}

main().catch((error) => {
  log.error(`Ishga tushirish xatosi: ${error.stack || error.message}`);
  process.exit(1);
});
