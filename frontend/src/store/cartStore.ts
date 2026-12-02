'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { CartBump, CartLine, CustomerForm, OrderBumpOffer, Product, ProductVariant } from '@/types';

const STORAGE_KEY = 'mrfood.cart.v1';

export interface AddLineInput {
  product: Product;
  variant?: ProductVariant | null;
  quantity?: number;
  options?: string[];
  note?: string;
}

interface CartState {
  lines: CartLine[];
  bump: CartBump | null;
  customer: CustomerForm;

  addLine: (input: AddLineInput) => string;
  setQuantity: (lineId: string, quantity: number) => void;
  increment: (lineId: string) => void;
  decrement: (lineId: string) => void;
  removeLine: (lineId: string) => void;
  setNote: (lineId: string, note: string) => void;

  setBump: (offer: OrderBumpOffer | null, quantity?: number) => void;
  setBumpQuantity: (quantity: number) => void;

  setCustomer: (patch: Partial<CustomerForm>) => void;
  clear: () => void;
}

export const EMPTY_CUSTOMER: CustomerForm = {
  name: '',
  phone: '',
  address: '',
  landmark: '',
  comment: '',
  deliveryType: 'delivery',
  paymentMethod: 'cash',
};

function buildLineId(productId: string, sizeId: string | null, options: string[]): string {
  return [productId, sizeId ?? 'std', [...options].sort().join('+') || 'none'].join('::');
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      bump: null,
      customer: EMPTY_CUSTOMER,

      addLine: ({ product, variant, quantity = 1, options = [], note = '' }) => {
        const sizeId = variant?.sizeId ?? null;
        const lineId = buildLineId(product.id, sizeId, options);
        const unitPrice = variant?.price ?? product.price ?? product.minPrice;

        set((state) => {
          const existing = state.lines.find((line) => line.lineId === lineId);

          if (existing) {
            return {
              lines: state.lines.map((line) =>
                line.lineId === lineId
                  ? { ...line, quantity: Math.min(line.quantity + quantity, 30), note: note || line.note }
                  : line,
              ),
            };
          }

          const next: CartLine = {
            lineId,
            productId: product.id,
            name: product.name,
            categoryId: String(product.categoryId),
            categoryName: product.categoryName,
            image: product.image,
            sizeId,
            sizeLabel: variant?.sizeLabel ?? null,
            unitPrice,
            quantity: Math.min(Math.max(quantity, 1), 30),
            options,
            note,
          };

          return { lines: [...state.lines, next] };
        });

        return lineId;
      },

      setQuantity: (lineId, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((line) => line.lineId !== lineId)
              : state.lines.map((line) =>
                  line.lineId === lineId ? { ...line, quantity: Math.min(quantity, 30) } : line,
                ),
        })),

      increment: (lineId) => get().setQuantity(lineId, (get().lines.find((l) => l.lineId === lineId)?.quantity ?? 0) + 1),

      decrement: (lineId) => get().setQuantity(lineId, (get().lines.find((l) => l.lineId === lineId)?.quantity ?? 0) - 1),

      removeLine: (lineId) => set((state) => ({ lines: state.lines.filter((line) => line.lineId !== lineId) })),

      setNote: (lineId, note) =>
        set((state) => ({
          lines: state.lines.map((line) => (line.lineId === lineId ? { ...line, note } : line)),
        })),

      setBump: (offer, quantity = 1) =>
        set(() =>
          offer
            ? {
                bump: {
                  offerId: offer.id,
                  productId: offer.productId,
                  name: offer.productName,
                  price: offer.bumpPrice,
                  quantity: Math.min(Math.max(quantity, 1), offer.maxQuantity || 1),
                },
              }
            : { bump: null },
        ),

      setBumpQuantity: (quantity) =>
        set((state) => (state.bump ? { bump: { ...state.bump, quantity: Math.max(1, Math.min(quantity, 10)) } } : state)),

      setCustomer: (patch) => set((state) => ({ customer: { ...state.customer, ...patch } })),

      clear: () => set({ lines: [], bump: null }),
    }),
    {
      name: STORAGE_KEY,
      // storage: default — localStorage (SSR'da zustand o'zi himoyalaydi)
      partialize: (state) => ({ lines: state.lines, bump: state.bump, customer: state.customer }),
      version: 1,
    },
  ),
);

/* ------------------------------- Selektorlar ------------------------------- */

export function selectItemsCount(state: { lines: CartLine[] }): number {
  return state.lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function selectItemsTotal(state: { lines: CartLine[] }): number {
  return state.lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
}

export function selectBumpTotal(state: { bump: CartBump | null }): number {
  return state.bump ? state.bump.price * state.bump.quantity : 0;
}

/** Taomlar + qo'shimcha (yetkazib berishsiz) — yetkazish narxi shundan hisoblanadi. */
export function selectGoodsTotal(state: { lines: CartLine[]; bump: CartBump | null }): number {
  return selectItemsTotal(state) + selectBumpTotal(state);
}

/**
 * DIQQAT: yetkazib berish narxi buyurtma summasiga bog'liq (`lib/delivery.ts`),
 * shuning uchun u bu yerda emas, menyu sozlamasi bor joyda qo'shiladi.
 * Bu selektor faqat taomlar summasini qaytaradi.
 */
export function selectTotal(state: { lines: CartLine[]; bump: CartBump | null }): number {
  return selectGoodsTotal(state);
}

export function selectLineQuantity(state: { lines: CartLine[] }, productId: string): number {
  return state.lines.filter((line) => line.productId === productId).reduce((sum, line) => sum + line.quantity, 0);
}
