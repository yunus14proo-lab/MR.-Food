# MR. FooD — Backend API

Telegram Mini App uchun backend: **menyu**, **buyurtmalar**, **Telegram bot (/start)** va **oshxona guruhiga yuborish + holat boshqarish**.

- Node.js 18+ / Express 4
- PostgreSQL + Prisma (`DATABASE_URL` bo'lmasa — avtomatik JSON zaxira saqlovchi, faqat dev uchun)
- Telegram Bot API (webhook **yoki** polling — `BOT_MODE` orqali avtomatik)
- Yetkazib berish: **Bo'ston ichida bepul** (`deliveryFee: 0`)

---

## 1. Tezkor boshlash (lokal)

```bash
cd backend
npm install
cp .env.example .env     # keyin .env ni to'ldiring
npm run dev
```

Server: `http://localhost:3000` · Health: `http://localhost:3000/health`

`.env` bo'sh bo'lsa ham server ishga tushadi:
- `DATABASE_URL` yo'q → buyurtmalar `backend/data/orders.json` ga saqlanadi
- `TELEGRAM_BOT_TOKEN` yo'q → bot o'chirilgan, REST API ishlaydi
- `MR_FOOD_KITCHEN_CHAT_ID` yo'q → buyurtma saqlanadi, guruhga yuborish `skipped` holatida log qilinadi

---

## 2. Env o'zgaruvchilari (eng muhimlari)

| O'zgaruvchi | Vazifasi | Fallback nomlari |
|---|---|---|
| `MINI_APP_URL` | `/start` tugmasi ochadigan Mini App (HTTPS) | `WEB_APP_URL`, `MR_FOOD_MINI_APP_URL`, `FRONTEND_URL` |
| `TELEGRAM_BOT_TOKEN` | @BotFather tokeni | `BOT_TOKEN`, `MR_FOOD_BOT_TOKEN` |
| `MR_FOOD_KITCHEN_CHAT_ID` | **Oshxona guruhi chat ID** (hali ulanmagan) | `KITCHEN_CHAT_ID`, `TELEGRAM_GROUP_ID`, `TELEGRAM_CHAT_ID` |
| `BOT_MODE` | `auto` / `webhook` / `polling` / `off` | `TELEGRAM_BOT_MODE` |
| `WEBHOOK_URL` | Webhook uchun tashqi manzil | `RENDER_EXTERNAL_URL`, `PUBLIC_URL`, `BASE_URL` |
| `DATABASE_URL` | PostgreSQL ulanishi (Neon pooler) | `POSTGRES_URL` |
| `DIRECT_DATABASE_URL` | *Ixtiyoriy* — migratsiyalar uchun pooler'siz ulanish; bo'sh bo'lsa `DATABASE_URL` dan avtomatik hisoblanadi | — |
| `CORS_ORIGINS` | Frontend domenlari (vergul bilan) | `CORS_ORIGIN`, `ALLOWED_ORIGINS` |
| `ADMIN_API_KEY` | `PATCH /api/orders/:id/status` va admin endpointlari uchun | `MR_FOOD_ADMIN_KEY` |

To'liq ro'yxat va izohlar: [`.env.example`](.env.example).

### Oshxona guruhini ulash (keyinchalik, bitta qiymat)

1. Botni guruhga qo'shib, admin qiling.
2. Guruh chat ID'sini oling (masalan `@getidsbot` yoki `GET /api/telegram/status` → `webhookInfo`).
3. `.env` ichida bitta qatorni to'ldiring:
   ```
   MR_FOOD_KITCHEN_CHAT_ID=-1001234567890
   ```
4. Serverni qayta ishga tushiring va tekshiring:
   ```bash
   curl -X POST http://localhost:3000/api/telegram/test -H "x-api-key: <ADMIN_API_KEY>"
   ```

Forum (topic) guruhida ishlatsangiz: `MR_FOOD_KITCHEN_THREAD_ID=<topic id>`.

---

## 3. Endpointlar

### Menyu

| Metod | Yo'l | Izoh |
|---|---|---|
| GET | `/api/menu` | Butun menyu: 6 kategoriya, 25 mahsulot, 4 o'lchamli pizzalar, rasm yo'llari, brend, yetkazib berish, Order Bump |
| GET | `/api/menu/categories` | Faqat kategoriyalar |
| GET | `/api/menu/categories/:categoryId` | Bitta kategoriya mahsulotlari bilan |
| GET | `/api/menu/items/:productId` | Bitta mahsulot (o'lchamlar/narxlar) |
| GET | `/api/menu/order-bump` | Order Bump takliflari |
| GET | `/api/menu/delivery` | Yetkazib berish shartlari |

Pizza mahsulotida narx `variants` ichida bo'ladi:

```json
{
  "id": "pizza-margarita",
  "hasSizes": true,
  "variants": [
    { "sizeId": "kichik", "sizeLabel": "Kichik", "diameter": "25 sm", "price": 50000 },
    { "sizeId": "orta",   "sizeLabel": "O'rta",  "diameter": "30 sm", "price": 65000 },
    { "sizeId": "katta",  "sizeLabel": "Katta",  "diameter": "35 sm", "price": 80000 },
    { "sizeId": "family", "sizeLabel": "Family", "diameter": "45 sm", "price": 100000 }
  ],
  "image": "/images/mr-food/pizzalar/pizza-margarita.jpg"
}
```

### Buyurtma yaratish

`POST /api/orders`

```json
{
  "items": [
    { "productId": "pizza-peperoni", "sizeId": "katta", "quantity": 2 },
    { "productId": "lavash-tandir", "quantity": 1 }
  ],
  "orderBump": { "offerId": "bump-kartoshka-fri", "quantity": 1 },
  "customer": {
    "name": "Yunus",
    "phone": "901234567",
    "address": "Bo'ston, Mustaqillik ko'chasi 12",
    "landmark": "Do'kon yonida",
    "comment": "Achchiq sous qo'shing",
    "deliveryType": "delivery",
    "paymentMethod": "cash"
  },
  "initData": "<Telegram.WebApp.initData>"
}
```

- `items[].sizeId` — pizzalar uchun **shart** (`kichik` / `orta` / `katta` / `family`; `1..4` ham qabul qilinadi)
- `orderBump` — `true`, `"bump-kartoshka-fri"`, `{ offerId, quantity }` yoki massiv
- **Narxlar serverdagi menyudan olinadi.** Mijoz yuborgan `total` faqat solishtiriladi; farq bo'lsa javobda `warnings[].TOTAL_MISMATCH` qaytadi, hisob esa server summasi bo'yicha bo'ladi.
- Holat: `NEW`

Javob (201):

```json
{
  "success": true,
  "data": { "orderId": 1, "publicId": "MF-000001", "status": "NEW", "total": 375000, "order": { "...": "..." } },
  "notification": { "kitchen": "sent", "reason": null, "pending": false }
}
```

`notification.kitchen`: `sent` · `skipped` (guruh/token sozlanmagan) · `failed` (Telegram xatosi).
**Guruh ulanmagan bo'lsa ham javob 201 bo'ladi va buyurtma bazada qoladi.**

### Buyurtma o'qish / holat

| Metod | Yo'l | Himoya | Izoh |
|---|---|---|---|
| GET | `/api/orders/:id` | — | `1` yoki `MF-000001` |
| GET | `/api/orders` | `x-api-key` | `?status=NEW&limit=50&offset=0` |
| GET | `/api/orders/statuses` | — | Barcha holatlar ro'yxati |
| PATCH | `/api/orders/:id/status` | `x-api-key` | `{ "status": "PREPARING", "note": "..." }` |

```bash
curl -X PATCH http://localhost:3000/api/orders/MF-000001/status \
  -H "Content-Type: application/json" -H "x-api-key: <ADMIN_API_KEY>" \
  -d '{"status":"ON_THE_WAY"}'
```

Holatlar va ruxsat etilgan o'tishlar:

```
NEW ──► ACCEPTED ──► PREPARING ──► ON_THE_WAY ──► DELIVERED
 └──────────────────────────────────────────────► CANCELLED
```

`DELIVERED` va `CANCELLED` — yakuniy holatlar (o'zgartirilmaydi). Orqaga qaytish ham mumkin emas (`TRANSITION_NOT_ALLOWED`).

### Telegram va servis

| Metod | Yo'l | Izoh |
|---|---|---|
| POST | `/api/telegram/webhook` | Telegram update'lari (`x-telegram-bot-api-secret-token` tekshiriladi) |
| GET | `/api/telegram/status` | Bot holati (admin) |
| POST | `/api/telegram/test` | Oshxona guruhiga test xabari (admin) |
| GET | `/health`, `/api/health` | Health check (Render uchun) |

Barcha xatolar bir xil shaklda:

```json
{ "success": false, "error": { "code": "INVALID_CART_ITEMS", "message": "...", "details": [] } }
```

---

## 4. Telegram bot

`/start` xabari (o'zbek tilida, Mini App tugmasi bilan):

```
🍕 MR. FooD’ga xush kelibsiz!
Issiq va sersuv pizzalar, mazali burgerlar, lavashlar hamda Bo'ston ichida bepul yetkazib berish xizmati sizni kutmoqda.
Buyurtma berish uchun pastdagi tugmani bosing 👇
```

Tagida inline Web App tugmasi: **🍕 Menyuni ochish** → `web_app: { url: MINI_APP_URL }`.
`MINI_APP_URL` haqiqiy HTTPS bo'lmasa (masalan hali `https://[MR_FOOD_VERCEL_URL]`), bot yiqilmaydi — xabar tugmasiz yuboriladi va log'da ogohlantirish chiqadi.

Boshqa komandalar: `/menu`, `/help`.

Oshxona guruhidagi chek ostida tugmalar: **✅ Qabul qilish · 👨‍🍳 Tayyorlanmoqda · 🛵 Yo'lga chiqdi · 🎉 Yetkazildi · ❌ Bekor qilish**.
Tugma bosilganda: holat yangilanadi → guruhdagi chek tahrirlanadi (yangi tugmalar bilan) → mijozga (agar Telegram ID bor bo'lsa) xabar yuboriladi.
Holatni o'zgartirishga faqat oshxona guruhidagi a'zolar yoki `MR_FOOD_ADMIN_IDS` ro'yxatidagilar haqli.

### Rejimlar (`BOT_MODE`)

| Qiymat | Xatti-harakat |
|---|---|
| `auto` (default) | `WEBHOOK_URL`/`RENDER_EXTERNAL_URL` bo'lsa → webhook, aks holda → polling |
| `webhook` | `setWebhook` + secret token. Manzil bo'lmasa avtomatik polling'ga tushadi |
| `polling` | Avval `deleteWebhook` (409 konflikt bo'lmasligi uchun), keyin `getUpdates` |
| `off` | Bot o'chiriladi, REST API ishlaydi |

Polling 409 (`Conflict`) kelsa: webhook o'chiriladi va eksponensial backoff bilan qayta urinadi.

---

## 5. Render'ga deploy

1. **Web Service** yarating → `Root Directory: backend`
2. Build: `npm install && npm run db:setup`
   (`db:setup` = Prisma client + migratsiyalar; `DIRECT_DATABASE_URL` ni o'zi hisoblaydi
   va Neon "uyqudan uyg'onayotgan" paytdagi P1001 xatosida 3 marta qayta uriniladi)
3. Start: `npm start`
4. Health Check Path: `/health`
5. Environment:

```
NODE_ENV=production
MINI_APP_URL=https://<vercel-domeningiz>
TELEGRAM_BOT_TOKEN=<bot token>
MR_FOOD_KITCHEN_CHAT_ID=        # guruh ulanganda to'ldiring
BOT_MODE=webhook
WEBHOOK_URL=https://<render-service>.onrender.com
TELEGRAM_WEBHOOK_SECRET=<tasodifiy uzun satr>
DATABASE_URL=<Neon pooler ulanishi>
CORS_ORIGINS=https://<vercel-domeningiz>
ADMIN_API_KEY=<tasodifiy uzun satr>
```

> **Neon haqida:** `DATABASE_URL` sifatida Neon bergan satrni o'zgartirmasdan
> qo'yavering (`...-pooler.<region>.aws.neon.tech`). Qolganini backend o'zi bajaradi:
> - migratsiyalar uchun pooler'siz `DIRECT_DATABASE_URL` ni hisoblab oladi
>   (Prisma `directUrl` siz **P1012** xatosi bilan build'ni yiqitadi);
> - Prisma tushunmaydigan `channel_binding=require` parametrini olib tashlaydi;
> - Neon "uxlab qolgan" bo'lsa, migratsiyani 3 marta qayta urinadi (**P1001**).

`WEBHOOK_URL` ni qo'ymasangiz ham Render `RENDER_EXTERNAL_URL` ni o'zi beradi va `BOT_MODE=auto` webhook'ni o'rnatadi.
Webhook server ko'tarilgandan keyin avtomatik `setWebhook` qilinadi — qo'lda chaqirish shart emas.

> Render'ning bepul tarifida servis "uxlab qolishi" mumkin; webhook rejimida birinchi so'rov kechikishi normal. Doimiy ishlash uchun pullik tarif yoki tashqi ping tavsiya etiladi.

### Migratsiya

```bash
npx prisma migrate dev --name init     # lokal (migratsiya fayllari yaratiladi)
npx prisma migrate deploy              # production
# yoki tezkor:
npx prisma db push
```

---

## 6. Fayl tuzilmasi

```
backend/
├── prisma/schema.prisma          # Order / OrderItem / OrderStatusLog
├── public/images/mr-food/        # mahsulot rasmlari (/images/mr-food/<kategoriya>/<id>.jpg)
├── src/
│   ├── server.js                 # kirish nuqtasi (repo → HTTP → bot)
│   ├── app.js                    # Express, CORS, static, route'lar
│   ├── config/env.js             # env o'qish + fallback nomlar
│   ├── data/menu.js              # MENYU VA NARXLAR (yagona manba)
│   ├── lib/menu-service.js       # katalog, narx hisoblash, o'lcham qidirish
│   ├── lib/order-status.js       # holatlar, o'tish qoidalari, tugmalar
│   ├── services/order.service.js # buyurtma logikasi (validatsiya + hisob)
│   ├── repo/                     # prisma-repo | file-repo (zaxira)
│   ├── routes/                   # menu / orders / telegram / health
│   ├── telegram/                 # api, bot, kitchen, messages, keyboards, init-data
│   └── middleware/               # logger, admin auth, rate limit, xatolar
└── .env.example
```

Narxni o'zgartirish kerak bo'lsa — faqat `src/data/menu.js`. API, Telegram cheki va hisob-kitob avtomatik moslashadi.

---

## 7. Xavfsizlik

- Narxlar faqat serverdan (mijoz `total` ga ta'sir qila olmaydi)
- `PATCH /api/orders/:id/status` va admin endpointlari — `x-api-key` (`ADMIN_API_KEY`). Production'da kalit yo'q bo'lsa endpoint `503` qaytaradi
- Telegram webhook — `secret_token` tekshiruvi
- `REQUIRE_TELEGRAM_INIT_DATA=true` bo'lsa buyurtma faqat imzolangan `initData` bilan qabul qilinadi (HMAC-SHA256)
- Holat tugmalari — faqat oshxona guruhi yoki `MR_FOOD_ADMIN_IDS`
- `POST /api/orders` — IP bo'yicha rate limit (default: 1 daqiqada 12 ta)
