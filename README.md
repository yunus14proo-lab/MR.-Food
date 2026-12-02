# MR. FooD — Telegram Mini App

Issiq pizzalar, sersuv burgerlar va mazali lavashlar. **Bo'ston ichida bepul yetkazib berish.**

```
MR. FOOD/
├── backend/     Node.js + Express + Prisma/PostgreSQL + Telegram Bot API
├── frontend/    Next.js (App Router) + TypeScript + Zustand + Telegram WebApp SDK
└── render.yaml  Backend uchun Render blueprint (ixtiyoriy)
```

| Qism | Nima qiladi | Hujjat |
|---|---|---|
| **backend** | Menyu API, buyurtmalar, narxni server tomonda tekshirish, Telegram `/start`, oshxona guruhiga chek + holat tugmalari | [backend/README.md](backend/README.md) |
| **frontend** | Onboarding → Home/Stories → Katalog → Mahsulot sheet → Savatcha/Order Bump → buyurtma | [frontend/README.md](frontend/README.md) |

---

## Tezkor ishga tushirish

```powershell
cd backend; npm install; npm run dev
```

```powershell
cd frontend; npm install; npm run dev
```

Backend `http://localhost:3000`, frontend `http://localhost:3000` — portlar to'qnashmasligi uchun
frontend'ni boshqa portda ishga tushiring:

```powershell
cd frontend; npx next dev -p 3001
```

So'ng `frontend/.env.local` ichida:

```
NEXT_PUBLIC_API_URL=http://localhost:3000
```

`.env` umuman bo'lmasa ham ikkala qism ishlaydi: backend JSON faylga saqlaydi,
frontend esa "demo rejimi"da lokal menyu bilan ishlaydi.

---

## Ulanish nuqtalari (bir martalik sozlash)

| Qayerda | O'zgaruvchi | Qiymat |
|---|---|---|
| backend | `TELEGRAM_BOT_TOKEN` | @BotFather tokeni |
| backend | `MR_FOOD_KITCHEN_CHAT_ID` | oshxona guruhi chat ID (keyin qo'shiladi) |
| backend | `DATABASE_URL` | PostgreSQL (Neon / Render) — menyu va rasmlar shu yerda |
| backend | `ADMIN_API_KEY` | admin panel kaliti (`/admin`) |
| backend | `MINI_APP_URL` | **bo'sh qoldiring** — avtomatik aniqlanadi |
| backend | `CORS_ORIGINS` | **bo'sh qoldiring** — bitta domen, CORS kerak emas |

### Deploy: bitta Render servisi

Render build paytida frontend statik HTML'ga eksport qilinib (`output: 'export'`)
backend ichiga ko'chiriladi, shuning uchun **bitta servis** ham API'ni, ham Mini
App'ni beradi:

```
https://<servis>.onrender.com/        -> Mini App
https://<servis>.onrender.com/api/    -> API
```

Afzalligi: alohida hosting shart emas, CORS muammosi yo'q, `MINI_APP_URL`
`RENDER_EXTERNAL_URL` dan o'zi olinadi — qo'lda yozish kerak emas.

Tekshirish: `GET /health` → `miniApp.bundled: true`, `miniApp.urlSource: "self"`.

### Admin panel — menyuni boshqarish

```
https://<servis>.onrender.com/admin
```

Kirish uchun `ADMIN_API_KEY` qiymati kerak (Render → Environment). Kalit faqat
brauzerda saqlanadi.

Imkoniyatlari:

- kategoriya va taom qo'shish / tahrirlash / o'chirish
- taomni menyudan vaqtincha yashirish
- pizza uchun 4 ta o'lcham va har biriga alohida narx
- **rasm biriktirish**: fayl yuklash yoki tayyor rasm manzilini kiritish

Menyu birinchi ishga tushishda `backend/src/data/menu.js` dan bazaga
ko'chiriladi, keyin esa bazadan o'qiladi. Buyurtma narxlari ham shu yerdan
hisoblanadi — ya'ni admin panelda narxni o'zgartirsangiz, buyurtma ham yangi
narx bilan hisoblanadi.

**Rasmlar bazada saqlanadi** (`menu_images` jadvali, `GET /api/images/<id>`).
Render bepul tarifida har deploy'da disk tozalanadi, baza esa saqlanib qoladi —
shuning uchun yuklangan rasmlar yo'qolmaydi. Chegara: bitta rasm uchun 4 MB.

### Frontend'ni alohida hostingga chiqarish (ixtiyoriy)

Render bepul tarifida servis 15 daqiqa tinch tursa uxlaydi va birinchi ochilish
~50 soniya ketishi mumkin. Tezlik muhim bo'lsa frontend'ni Vercel'ga chiqaring:

1. Vercel'da **Root Directory** = `frontend`
2. `NEXT_PUBLIC_API_URL` = Render backend manzili
3. Render'da `MINI_APP_URL` va `CORS_ORIGINS` = Vercel domeni

Shunda backend ichidagi nusxa ishlatilmaydi (`MINI_APP_URL` ustun turadi).

---

## Rasmlar

- frontend: `frontend/public/images/mr-food/<slug>.jpg`
- backend (ixtiyoriy): `backend/public/images/mr-food/<kategoriya>/<slug>.jpg`

Slug ro'yxati: [frontend/public/images/mr-food/README.md](frontend/public/images/mr-food/README.md).
Rasm yo'q bo'lsa ilova kategoriya emojisi bilan chiroyli fallback ko'rsatadi.

---

## Narxni o'zgartirish

Menyu va narxlar **ikkita** joyda bir xil turadi:

1. `backend/src/data/menu.js` — haqiqiy manba (buyurtma shu bo'yicha hisoblanadi)
2. `frontend/src/services/menu.mock.ts` — faqat demo rejimi uchun nusxa

Backend ulangan bo'lsa frontend narxni API'dan oladi, shuning uchun amalda
`backend/src/data/menu.js` ni tahrirlash kifoya.
