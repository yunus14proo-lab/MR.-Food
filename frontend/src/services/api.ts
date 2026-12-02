/**
 * Backend API bilan ishlovchi YAGONA joy.
 *
 * Rejimlar:
 *  - NEXT_PUBLIC_API_URL to'ldirilgan  -> haqiqiy backend (Render)
 *  - bo'sh yoki NEXT_PUBLIC_FORCE_MOCK -> "demo rejimi": menyu lokal mock'dan,
 *    buyurtmalar brauzer xotirasiga saqlanadi. Ilova xato bermaydi.
 *
 * Backend ulangandan keyin bu fayldagi hech narsani o'zgartirish shart emas —
 * faqat .env.local ichida NEXT_PUBLIC_API_URL ni yozish kifoya.
 */

import { deliveryConfig, deliveryFeeFor } from '@/lib/delivery';
import { MOCK_MENU } from '@/services/menu.mock';
import { ApiError } from '@/types';
import type {
  CreateOrderPayload,
  DataSource,
  Menu,
  Order,
  OrderItem,
  OrderResult,
} from '@/types';

const RAW_BASE_INPUT = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

/**
 * `same-origin` — backend Mini App bilan BIR XIL domendan tarqatilganda
 * (masalan, Render servisining o'zi frontend'ni ham beradi). Bu holda
 * so'rovlar nisbiy yo'l bilan ketadi: `/api/menu`. CORS umuman kerak emas.
 */
const SAME_ORIGIN = RAW_BASE_INPUT.toLowerCase() === 'same-origin';
const RAW_BASE = SAME_ORIGIN ? '' : RAW_BASE_INPUT;
const RAW_IMAGE_BASE = (process.env.NEXT_PUBLIC_IMAGE_BASE_URL ?? '').trim().replace(/\/+$/, '');

export const API_BASE = RAW_BASE;
export const FORCE_MOCK = (process.env.NEXT_PUBLIC_FORCE_MOCK ?? '').trim() === 'true';

/** Backend ulanganmi? (demo rejimi emasmi) */
export const isApiConfigured = (Boolean(API_BASE) || SAME_ORIGIN) && !FORCE_MOCK;

const REQUEST_TIMEOUT_MS = 15_000;
const MOCK_ORDERS_KEY = 'mrfood.mock-orders.v1';
const MOCK_SEQ_KEY = 'mrfood.mock-order-seq.v1';

/* --------------------------------- Yordamchilar --------------------------------- */

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; details?: Array<{ field?: string; code?: string; message: string }> };
  notification?: OrderResult['notification'];
  warnings?: OrderResult['warnings'];
  message?: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<ApiEnvelope<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'x-client-source': 'mini-app',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
      cache: 'no-store',
    });

    const body = (await response.json().catch(() => ({}))) as ApiEnvelope<T>;

    if (!response.ok || body.success === false) {
      throw new ApiError(
        body.error ?? { code: 'REQUEST_FAILED', message: `So'rov bajarilmadi (HTTP ${response.status})` },
        response.status,
      );
    }

    return body;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const aborted = error instanceof DOMException && error.name === 'AbortError';
    throw new ApiError({
      code: aborted ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: aborted
        ? "Server javob bermadi. Internetni tekshirib, qayta urinib ko'ring."
        : "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.",
    });
  } finally {
    clearTimeout(timer);
  }
}

/* ----------------------------------- Menyu ----------------------------------- */

export interface MenuResult {
  menu: Menu;
  source: DataSource;
  /** API ishlamagan bo'lsa — nega mock'ga o'tganimiz */
  fallbackReason?: string;
}

/**
 * Menyuni oladi. Backend ulanmagan yoki javob bermasa — lokal mock
 * qaytaradi, shuning uchun UI hech qachon bo'sh qolmaydi.
 */
export async function fetchMenu(): Promise<MenuResult> {
  if (!isApiConfigured) {
    return { menu: MOCK_MENU, source: 'mock', fallbackReason: 'NEXT_PUBLIC_API_URL sozlanmagan' };
  }

  try {
    const body = await request<Menu>('/api/menu');
    if (!body.data || !Array.isArray(body.data.categories) || body.data.categories.length === 0) {
      return { menu: MOCK_MENU, source: 'mock', fallbackReason: "Menyu bo'sh keldi" };
    }
    return { menu: body.data, source: 'api' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Noma’lum xato';
    return { menu: MOCK_MENU, source: 'mock', fallbackReason: message };
  }
}

/* --------------------------------- Buyurtma --------------------------------- */

/**
 * Buyurtmani yuboradi.
 *  - Demo rejimida: lokal "buyurtma" yaratiladi (brauzerda saqlanadi).
 *  - API rejimida: xatolar ApiError sifatida tashlanadi, chunki mijoz
 *    buyurtma yuborilmaganini bilishi kerak (jim mock'ga o'tmaymiz).
 */
export async function submitOrder(payload: CreateOrderPayload): Promise<OrderResult> {
  if (!isApiConfigured) {
    return createMockOrder(payload);
  }

  const body = await request<{ order: Order; publicId: string; status: string; total: number }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  const order = body.data?.order;
  if (!order) {
    throw new ApiError({ code: 'EMPTY_RESPONSE', message: 'Server buyurtma ma’lumotini qaytarmadi' });
  }

  return {
    order,
    notification: body.notification ?? null,
    warnings: body.warnings,
    source: 'api',
  };
}

export async function fetchOrder(idOrPublicId: string): Promise<{ order: Order | null; source: DataSource }> {
  if (!isApiConfigured) {
    return { order: readMockOrders().find((item) => item.publicId === idOrPublicId) ?? null, source: 'mock' };
  }

  try {
    const body = await request<Order>(`/api/orders/${encodeURIComponent(idOrPublicId)}`);
    return { order: body.data ?? null, source: 'api' };
  } catch {
    return { order: null, source: 'api' };
  }
}

/* ------------------------------ Demo (mock) rejimi ------------------------------ */

function readMockOrders(): Order[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MOCK_ORDERS_KEY);
    return raw ? (JSON.parse(raw) as Order[]) : [];
  } catch {
    return [];
  }
}

function writeMockOrder(order: Order) {
  if (typeof window === 'undefined') return;
  try {
    const orders = [order, ...readMockOrders()].slice(0, 30);
    window.localStorage.setItem(MOCK_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    /* localStorage mavjud bo'lmasa — jim o'tamiz */
  }
}

function nextMockSequence(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const current = Number.parseInt(window.localStorage.getItem(MOCK_SEQ_KEY) ?? '0', 10) || 0;
    const next = current + 1;
    window.localStorage.setItem(MOCK_SEQ_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

/** Backend'dagi narx hisoblash mantig'ining nusxasi (demo uchun). */
function createMockOrder(payload: CreateOrderPayload): OrderResult {
  const productIndex = new Map(
    MOCK_MENU.categories.flatMap((category) => category.items.map((item) => [item.id, item] as const)),
  );

  const items: OrderItem[] = [];
  let itemId = 1;

  for (const line of payload.items) {
    const product = productIndex.get(line.productId);
    if (!product) continue;

    const variant = line.sizeId ? product.variants.find((item) => item.sizeId === line.sizeId) : null;
    const unitPrice = variant?.price ?? product.price ?? product.minPrice;

    items.push({
      id: itemId++,
      productId: product.id,
      name: product.name,
      categoryId: String(product.categoryId),
      categoryName: product.categoryName,
      sizeId: variant?.sizeId ?? null,
      sizeLabel: variant?.sizeLabel ?? null,
      unitPrice,
      quantity: line.quantity,
      lineTotal: unitPrice * line.quantity,
      isBump: false,
      bumpOfferId: null,
    });
  }

  if (payload.orderBump) {
    const offer = MOCK_MENU.orderBump.offers.find((item) => item.id === payload.orderBump?.offerId);
    if (offer) {
      items.push({
        id: itemId++,
        productId: offer.productId,
        name: offer.productName,
        categoryId: 'snaklar',
        categoryName: 'Snaklar',
        sizeId: null,
        sizeLabel: null,
        unitPrice: offer.bumpPrice,
        quantity: payload.orderBump.quantity,
        lineTotal: offer.bumpPrice * payload.orderBump.quantity,
        isBump: true,
        bumpOfferId: offer.id,
      });
    }
  }

  const itemsTotal = items.filter((item) => !item.isBump).reduce((sum, item) => sum + item.lineTotal, 0);
  const bumpTotal = items.filter((item) => item.isBump).reduce((sum, item) => sum + item.lineTotal, 0);
  // Demo rejimida ham server bilan BIR XIL qoida:
  // summa 100 000 so'mdan kam bo'lsa 5 000 so'm, aks holda bepul.
  const deliveryFee = deliveryFeeFor(
    itemsTotal + bumpTotal,
    deliveryConfig(MOCK_MENU),
    payload.customer.deliveryType
  );
  const sequence = nextMockSequence();
  const now = new Date().toISOString();

  const order: Order = {
    id: sequence,
    publicId: `MF-${String(sequence).padStart(6, '0')}`,
    status: 'NEW',
    statusLabel: 'Yangi buyurtma',
    statusEmoji: '🆕',
    customer: {
      name: payload.customer.name,
      phone: payload.customer.phone,
      address: payload.customer.address || null,
      landmark: payload.customer.landmark || null,
      comment: payload.customer.comment || null,
    },
    delivery: {
      type: payload.customer.deliveryType,
      zoneId: 'boston',
      zone: "Bo'ston",
      fee: deliveryFee,
      isFree: deliveryFee === 0,
    },
    payment: { method: payload.customer.paymentMethod },
    items,
    totals: { itemsTotal, bumpTotal, deliveryFee, total: itemsTotal + bumpTotal + deliveryFee },
    telegram: {},
    source: 'mini-app-demo',
    statusHistory: [{ status: 'NEW', createdAt: now }],
    createdAt: now,
    updatedAt: now,
  };

  writeMockOrder(order);

  return {
    order,
    notification: { kitchen: 'skipped', reason: 'Demo rejimi — backend ulanmagan', pending: true },
    source: 'mock',
  };
}

export function getMockOrders(): Order[] {
  return readMockOrders();
}

/* ----------------------------------- Rasmlar ----------------------------------- */

/**
 * Bitta mahsulot uchun rasm manzillari ro'yxati (birinchisidan boshlab sinaladi):
 *   1) /images/mr-food/<slug>.jpg              — frontend public/ papkasi
 *   2) /images/mr-food/<slug>.png
 *   3) /images/mr-food/<kategoriya>/<slug>.jpg — backend tuzilmasi
 *   4) <API_BASE>/images/mr-food/...           — backend static papkasi
 * Birortasi topilmasa komponent chiroyli fallback (emoji + gradient) ko'rsatadi.
 */
export function imageCandidates(product: { id: string; categoryId: string | number; image?: string }): string[] {
  const slug = product.id;
  const categoryId = String(product.categoryId);
  const imageBase = RAW_IMAGE_BASE || API_BASE;

  const localPaths = [
    `/images/mr-food/${slug}.jpg`,
    `/images/mr-food/${slug}.png`,
    `/images/mr-food/${categoryId}/${slug}.jpg`,
  ];

  if (product.image && !localPaths.includes(product.image)) {
    localPaths.push(product.image);
  }

  const remotePaths = imageBase
    ? [`${imageBase}/images/mr-food/${categoryId}/${slug}.jpg`, `${imageBase}/images/mr-food/${slug}.jpg`]
    : [];

  return [...localPaths, ...remotePaths];
}
