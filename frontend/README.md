# MR. FooD — Frontend (Telegram Mini App)

Next.js **App Router** + **TypeScript** + **Zustand** + **Telegram WebApp SDK**.
Yorqin fast-food uslubi, Apple-inspired glassmorphism kartalar, silliq animatsiyalar va
mobil ekranga moslashgan **sticky savatcha paneli**.

Yetkazib berish: **Bo'ston ichida bepul** (0 so'm).

---

## 1. Tezkor boshlash

```bash
cd frontend
npm install
cp .env.example .env.local     # ixtiyoriy — bo'sh bo'lsa demo rejimi ishlaydi
npm run dev
```

`http://localhost:3000` ochiladi. Telegram tashqarisida ham to'liq ishlaydi
(SDK bo'lmasa barcha Telegram funksiyalari jim o'tadi).

### Demo rejimi (backend hali ulanmagan)

`NEXT_PUBLIC_API_URL` bo'sh bo'lsa:

- menyu `src/services/menu.mock.ts` dan o'qiladi (backend bilan **bir xil** narxlar),
- buyurtma brauzer `localStorage`'iga saqlanadi va "Demo" deb belgilanadi,
- hech qanday xato chiqmaydi, butun oqimni sinab ko'rish mumkin.

Yuqori panelda **DEMO** yorlig'i ko'rinadi. Backend ulangach yorliq o'zi yo'qoladi.

### Backend'ni ulash

```bash
# .env.local
NEXT_PUBLIC_API_URL=https://mr-food-backend.onrender.com
```

Boshqa hech narsani o'zgartirish shart emas — barcha chaqiruvlar
[`src/services/api.ts`](src/services/api.ts) ichida.

---

## 2. 5 bosqichli konversiya oqimi

| # | Bosqich | Fayllar |
|---|---|---|
| 1 | **Onboarding** — yonboshga suriladigan 4 slayd + "Boshlash" | [`components/onboarding/OnboardingOverlay.tsx`](src/components/onboarding/OnboardingOverlay.tsx), [`store/onboardingStore.ts`](src/store/onboardingStore.ts) |
| 2 | **Bosh sahifa + Stories** — kutib olish, aksiya/hit storylari, ommabop taomlar, bepul yetkazish banneri | [`app/page.tsx`](src/app/page.tsx), [`components/home/`](src/components/home) |
| 3 | **Katalog** — jonli qidiruv, 7 ta filtr, narx formati | [`app/catalog/page.tsx`](src/app/catalog/page.tsx), [`components/catalog/SearchBar.tsx`](src/components/catalog/SearchBar.tsx) |
| 4 | **Mahsulot Bottom Sheet** — pizza 4 o'lchami (narx darhol o'zgaradi), qo'shimchalar, izoh, miqdor, sticky tugma | [`components/catalog/ProductSheet.tsx`](src/components/catalog/ProductSheet.tsx) |
| 5 | **Savatcha + Order Bump + yuborish** | [`app/cart/page.tsx`](src/app/cart/page.tsx), [`components/cart/`](src/components/cart) |

Onboarding holati **Telegram CloudStorage**'da (mavjud bo'lsa) va `localStorage`'da
saqlanadi. Profil sahifasidagi **"Onboarding'ni qayta ko'rish"** tugmasi orqali
istalgan vaqt qayta ochiladi.

---

## 3. Fayl tuzilmasi

```
frontend/src/
├── app/
│   ├── layout.tsx           # Telegram SDK script, metadata, viewport
│   ├── providers.tsx        # SDK init, mavzu, menyu yuklash, global qatlamlar
│   ├── page.tsx             # Bosh sahifa (Stories, hero, kategoriyalar, hitlar)
│   ├── catalog/page.tsx     # Katalog (qidiruv + filtrlar)
│   ├── cart/page.tsx        # Savatcha -> Order Bump -> forma -> muvaffaqiyat
│   └── profile/page.tsx     # Profil, buyurtmalar tarixi, sozlamalar
├── components/
│   ├── onboarding/          # OnboardingOverlay (swipe slaydlar)
│   ├── home/                # Stories, StoryViewer, HomeSections
│   ├── catalog/             # ProductCard, SearchBar, CategoryTabs, ProductSheet
│   ├── cart/                # CartItemRow, OrderBumpCard, CheckoutForm, OrderSuccess, StickyCartBar
│   ├── layout/              # TopBar, BottomNav
│   └── ui/                  # BottomSheet, Button, GlassCard, SafeImage, Stepper, Toast, PriceTag
├── services/
│   ├── api.ts               # ⬅ BACKEND ULANISH NUQTASI (yagona joy)
│   └── menu.mock.ts         # demo menyu (backend nusxasi)
├── store/                   # cartStore, menuStore, uiStore, onboardingStore, orderStore
├── lib/                     # telegram.ts (SDK qobig'i), format.ts, cn.ts
├── hooks/                   # useMounted, useDebounced, useTelegramUser, useLockBodyScroll
└── types/                   # backend javoblariga mos tiplar
```

---

## 4. Backend bilan kontrakt

`src/services/api.ts` quyidagilarni chaqiradi:

| Funksiya | Endpoint |
|---|---|
| `fetchMenu()` | `GET /api/menu` |
| `submitOrder(payload)` | `POST /api/orders` |
| `fetchOrder(publicId)` | `GET /api/orders/:id` |

Yuboriladigan `POST /api/orders` tanasi:

```json
{
  "items": [{ "productId": "pizza-margarita", "sizeId": "family", "quantity": 1 }],
  "orderBump": { "offerId": "bump-kartoshka-fri", "quantity": 1 },
  "customer": {
    "name": "Yunus",
    "phone": "+998901234567",
    "address": "Bo'ston, ...",
    "landmark": "",
    "comment": "Pizza margarita (Family): Achchiq sous",
    "deliveryType": "delivery",
    "paymentMethod": "cash"
  },
  "total": 112000,
  "initData": "<Telegram.WebApp.initData>"
}
```

Muhim jihatlar:

- **Narx server tomonida qayta hisoblanadi.** Frontend `total` ni faqat
  solishtirish uchun yuboradi — backend farqni `warnings[].TOTAL_MISMATCH`
  sifatida qaytaradi va o'z hisobini ishlatadi.
- **`initData`** har bir buyurtmada yuboriladi, shuning uchun backendda
  `REQUIRE_TELEGRAM_INIT_DATA=true` qilish mumkin.
- **Qo'shimchalar (sous, piyozsiz, ...) narxga ta'sir qilmaydi.** Ular
  mahsulot izohi sifatida umumiy `comment` ga yig'iladi va oshxona chekida
  ko'rinadi. Shu sabab server narxi bilan ziddiyat bo'lmaydi.
- API xatolari `ApiError` (`code`, `message`, `details`) sifatida kelib,
  forma maydonlariga (ism / telefon / manzil) biriktiriladi.
- API rejimida tarmoq xatosi bo'lsa **jim mock'ga o'tilmaydi** — mijoz
  buyurtma ketmaganini biladi.

---

## 5. Rasmlar

Rasm yo'li: `/images/mr-food/<slug>.jpg`.
To'liq ro'yxat va qoidalar: [`public/images/mr-food/README.md`](public/images/mr-food/README.md).

Rasm hali qo'yilmagan bo'lsa `SafeImage` kategoriya emojisi + iliq gradient
ko'rsatadi; fayl qo'yilgach avtomatik chiqadi (kod o'zgarmaydi).

---

## 6. Deploy (Vercel)

1. Vercel'da **New Project** → repo'ni tanlang → **Root Directory: `frontend`**
2. Framework: Next.js (avtomatik aniqlanadi)
3. Environment Variables:
   ```
   NEXT_PUBLIC_API_URL=https://<render-backend>.onrender.com
   ```
4. Deploy'dan keyin domenni backend'ga bering:
   - backend `.env`: `MINI_APP_URL=https://<vercel-domen>`
   - backend `.env`: `CORS_ORIGINS=https://<vercel-domen>`
5. @BotFather → bot → *Menu Button* (yoki backend `/start` tugmasi) shu domenga ishlaydi.

> Telegram Mini App faqat **HTTPS** manzilni qabul qiladi. Lokal sinov uchun
> `npm run dev` + tunnel (ngrok/cloudflared) ishlatish mumkin.

---

## 7. Telegram integratsiyasi

[`src/lib/telegram.ts`](src/lib/telegram.ts) — SDK ustidan xavfsiz qobiq:

- `ready()`, `expand()`, header/background rang, yopishni tasdiqlash
- light/dark mavzu (`colorScheme` → `<html class="dark">`)
- **HapticFeedback** (tugma bosish, tanlov, muvaffaqiyat/xato)
- **BackButton** — bottom sheet va stories'ni yopadi
- **CloudStorage** — onboarding holati (fallback: `localStorage`)
- `initData` va foydalanuvchi profili (ism forma'da oldindan to'ldiriladi)
