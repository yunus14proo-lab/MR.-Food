/**
 * Backend (MR. FooD API) javoblariga mos tiplar.
 * Shakllar `GET /api/menu` va `POST /api/orders` javoblaridan olingan.
 */

export type CategoryId =
  | 'hot-dog'
  | 'xaggi-nonburger'
  | 'lavash'
  | 'burgerlar'
  | 'snaklar'
  | 'pizzalar';

export type PizzaSizeId = 'kichik' | 'orta' | 'katta' | 'family';

export interface PizzaSize {
  id: string;
  label: string;
  shortLabel?: string;
  diameter?: string;
  slices?: number;
}

/** Backend'dan keladigan tarjimalar (bo'sh bo'lsa o'zbekcha matn ishlatiladi) */
export interface I18nText {
  ru: { name: string; description: string };
  en: { name: string; description: string };
}

export interface ProductVariant {
  sizeId: string;
  sizeLabel: string;
  shortLabel?: string;
  diameter?: string;
  slices?: number;
  price: number;
  sizeLabelI18n?: { ru: string; en: string };
}

export interface Product {
  id: string;
  name: string;
  categoryId: CategoryId | string;
  categoryName: string;
  description: string;
  /** Backend yo'li: /images/mr-food/<kategoriya>/<id>.jpg */
  image: string;
  currency: string;
  hasSizes: boolean;
  price: number | null;
  minPrice: number;
  maxPrice: number;
  variants: ProductVariant[];
  isAvailable: boolean;
  imageUrl?: string | null;
  i18n?: I18nText;
}

export interface MenuCategory {
  i18n?: I18nText;
  id: CategoryId | string;
  name: string;
  emoji: string;
  description: string;
  sortOrder: number;
  image: string;
  sizes: PizzaSize[] | null;
  itemsCount: number;
  items: Product[];
}

export interface OrderBumpOffer {
  i18n?: { ru: { label: string; description: string }; en: { label: string; description: string } } | null;
  id: string;
  productId: string;
  productName: string;
  label: string;
  description: string;
  bumpPrice: number;
  price: number;
  originalPrice: number;
  saving: number;
  maxQuantity: number;
  badge?: string;
  image: string;
  currency: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  /** Shu summadan boshlab bepul (backend `delivery.freeFrom` bilan bir xil) */
  freeFrom?: number;
  isFree?: boolean;
  isDefault?: boolean;
  note?: string;
}

export interface DeliveryType {
  id: 'delivery' | 'pickup' | string;
  name: string;
  isDefault?: boolean;
  fee?: number;
}

export interface PaymentMethod {
  id: 'cash' | 'card' | 'click' | string;
  name: string;
  isDefault?: boolean;
}

export interface Menu {
  brand: {
    name: string;
    tagline: string;
    phone: string | null;
    workHours: string;
    currency: string;
    miniAppUrl: string | null;
  };
  delivery: {
    fee: number;
    /** Shu summadan boshlab yetkazib berish bepul (0 — qoida yo'q) */
    freeFrom: number;
    isFree: boolean;
    freeDeliveryNote: string;
    notes?: Record<'uz' | 'ru' | 'en', { short: string; fee: string; free: string; badge: string }>;
    minOrderAmount: number;
    defaultZoneId: string;
    zones: DeliveryZone[];
    types: DeliveryType[];
  };
  paymentMethods: PaymentMethod[];
  orderBump: {
    enabled: boolean;
    title: string;
    subtitle: string;
    i18n?: { ru: { title: string; subtitle: string }; en: { title: string; subtitle: string } };
    offers: OrderBumpOffer[];
  };
  pizzaSizes: PizzaSize[];
  categories: MenuCategory[];
  totalItems: number;
}

/* ----------------------------- Savatcha ----------------------------- */

export interface CartLine {
  /** productId + sizeId + tanlovlar birikmasi (bir xil mahsulotning turli variantlari uchun) */
  lineId: string;
  productId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  image: string;
  sizeId: string | null;
  sizeLabel: string | null;
  unitPrice: number;
  quantity: number;
  /** Pullik bo'lmagan tanlovlar (sous, piyozsiz, ...) — izohga qo'shiladi */
  options: string[];
  note: string;
}

export interface CartBump {
  offerId: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

/* ------------------------- Buyurtma yuborish ------------------------- */

export interface CustomerForm {
  name: string;
  phone: string;
  address: string;
  landmark: string;
  comment: string;
  deliveryType: 'delivery' | 'pickup';
  paymentMethod: 'cash' | 'card' | 'click';
}

export interface CreateOrderPayload {
  items: Array<{
    productId: string;
    sizeId?: string | null;
    quantity: number;
    note?: string;
  }>;
  orderBump?: { offerId: string; quantity: number } | null;
  customer: CustomerForm;
  total: number;
  initData?: string;
  telegramUser?: {
    id?: number;
    username?: string;
    first_name?: string;
    last_name?: string;
  } | null;
  source?: string;
}

export type OrderStatus = 'NEW' | 'ACCEPTED' | 'PREPARING' | 'ON_THE_WAY' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  id: number;
  productId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  sizeId: string | null;
  sizeLabel: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isBump: boolean;
  bumpOfferId: string | null;
}

export interface Order {
  id: number;
  publicId: string;
  status: OrderStatus;
  statusLabel: string;
  statusEmoji: string;
  customer: {
    name: string;
    phone: string;
    address: string | null;
    landmark: string | null;
    comment: string | null;
  };
  delivery: { type: string; zoneId: string; zone: string; fee: number; isFree: boolean };
  payment: { method: string };
  items: OrderItem[];
  totals: { itemsTotal: number; bumpTotal: number; deliveryFee: number; total: number };
  telegram: Record<string, unknown>;
  source: string;
  statusHistory: Array<{ status: OrderStatus; createdAt: string | null }>;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrderResult {
  order: Order;
  notification: { kitchen: string; reason: string | null; pending: boolean } | null;
  warnings?: Array<{ code: string; message: string }>;
  /** 'api' — backend javobi, 'mock' — demo rejimi */
  source: DataSource;
}

export type DataSource = 'api' | 'mock';

export interface ApiFailure {
  code: string;
  message: string;
  details?: Array<{ field?: string; code?: string; message: string }>;
}

export class ApiError extends Error {
  code: string;
  details?: ApiFailure['details'];
  statusCode?: number;

  constructor(failure: ApiFailure, statusCode?: number) {
    super(failure.message);
    this.name = 'ApiError';
    this.code = failure.code;
    this.details = failure.details;
    this.statusCode = statusCode;
  }
}
