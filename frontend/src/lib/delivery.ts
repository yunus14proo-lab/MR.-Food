/**
 * Yetkazib berish narxi — YAGONA qoida.
 *
 *   summa < freeFrom   -> fee
 *   summa >= freeFrom  -> 0 (bepul)
 *   olib ketish        -> 0
 *
 * Qiymatlar backend'dan (`/api/menu` → delivery) keladi, shuning uchun savat,
 * checkout va serverdagi hisob bir xil natija beradi. Backend javob bermasa
 * quyidagi zaxira qiymatlar ishlatiladi.
 */

import type { Menu } from '@/types';

export const DEFAULT_DELIVERY = { fee: 5000, freeFrom: 100_000 };

export type DeliveryConfig = { fee: number; freeFrom: number };

/** Menyudan yetkazib berish sozlamasini oladi (menyu yo'q bo'lsa — zaxira). */
export function deliveryConfig(menu?: Menu | null): DeliveryConfig {
  const fee = Number(menu?.delivery?.fee);
  const freeFrom = Number(menu?.delivery?.freeFrom);
  return {
    fee: Number.isFinite(fee) ? fee : DEFAULT_DELIVERY.fee,
    freeFrom: Number.isFinite(freeFrom) ? freeFrom : DEFAULT_DELIVERY.freeFrom,
  };
}

export function deliveryFeeFor(
  goodsTotal: number,
  config: DeliveryConfig = DEFAULT_DELIVERY,
  deliveryType: 'delivery' | 'pickup' | string = 'delivery'
): number {
  if (deliveryType === 'pickup') return 0;
  if (config.freeFrom > 0 && goodsTotal >= config.freeFrom) return 0;
  return config.fee;
}

/** Bepul yetkazishga qancha qoldi (0 — allaqachon bepul). */
export function amountUntilFree(goodsTotal: number, config: DeliveryConfig = DEFAULT_DELIVERY): number {
  if (config.freeFrom <= 0) return 0;
  return Math.max(0, config.freeFrom - goodsTotal);
}
