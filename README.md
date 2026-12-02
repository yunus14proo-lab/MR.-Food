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
| backend | `MINI_APP_URL` | Vercel domeni (`/start` tugmasi shuni ochadi) |
| backend | `CORS_ORIGINS` | Vercel domeni |
| backend | `DATABASE_URL` | Render PostgreSQL |
| frontend | `NEXT_PUBLIC_API_URL` | Render backend manzili |

Deploy: **backend → Render**, **frontend → Vercel** (Root Directory: `frontend`).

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
