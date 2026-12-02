/**
 * Admin panel uchun backend chaqiruvlari.
 *
 * Kalit (ADMIN_API_KEY) brauzerda localStorage'da saqlanadi va har bir
 * so'rovda `x-api-key` sarlavhasida yuboriladi.
 */

import { API_BASE } from '@/services/api';

const KEY_STORAGE = 'mrfood.admin-key.v1';

export type AdminVariant = {
  id?: number;
  sizeId: string;
  label: string;
  shortLabel?: string;
  diameter?: string;
  slices?: number | null;
  price: number;
  sortOrder?: number;
};

export type AdminProduct = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  nameRu?: string | null;
  nameEn?: string | null;
  descriptionRu?: string | null;
  descriptionEn?: string | null;
  price: number | null;
  imageUrl: string | null;
  isAvailable: boolean;
  sortOrder: number;
  variants: AdminVariant[];
};

export type AdminCategory = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  products: AdminProduct[];
};

export type AdminMenu = {
  editable: boolean;
  store: { source: string; editable: boolean; loadedAt: string | null; error: string | null };
  categories: AdminCategory[];
  sizeTemplate: Array<{ id: string; label: string; shortLabel?: string; diameter?: string; slices?: number }>;
};

export class AdminError extends Error {
  code: string;
  status: number;
  details?: Array<{ field?: string; message: string }>;

  constructor(message: string, code = 'ERROR', status = 0, details?: Array<{ field?: string; message: string }>) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/* ------------------------------- Kalit --------------------------------- */

export function getKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setKey(value: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (value) window.localStorage.setItem(KEY_STORAGE, value);
    else window.localStorage.removeItem(KEY_STORAGE);
  } catch {
    /* localStorage o'chirilgan bo'lishi mumkin */
  }
}

/* ------------------------------ So'rovlar ------------------------------ */

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const key = getKey();
  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'x-api-key': key, ...(init?.headers ?? {}) },
      cache: 'no-store',
    });
  } catch {
    throw new AdminError('Serverga ulanib bo‘lmadi. Internetni tekshiring.', 'NETWORK');
  }

  const body = await response.json().catch(() => ({}));

  if (!response.ok || body?.success === false) {
    const error = body?.error ?? {};
    throw new AdminError(
      error.message || `So‘rov bajarilmadi (HTTP ${response.status})`,
      error.code || 'REQUEST_FAILED',
      response.status,
      error.details
    );
  }

  return (body?.data ?? body) as T;
}

export function fetchAdminMenu(): Promise<AdminMenu> {
  return request<AdminMenu>('/api/admin/menu');
}

export function saveProduct(product: {
  id?: string;
  categoryId: string;
  name: string;
  description?: string;
  nameRu?: string;
  nameEn?: string;
  descriptionRu?: string;
  descriptionEn?: string;
  price?: number | null;
  imageUrl?: string | null;
  isAvailable?: boolean;
  sortOrder?: number;
  variants?: AdminVariant[];
}): Promise<AdminProduct> {
  const id = product.id ? `/${encodeURIComponent(product.id)}` : '';
  return request<AdminProduct>(`/api/admin/menu/products${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  });
}

export function deleteProduct(id: string): Promise<unknown> {
  return request(`/api/admin/menu/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function saveCategory(category: {
  id?: string;
  name: string;
  emoji?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
}): Promise<AdminCategory> {
  const id = category.id ? `/${encodeURIComponent(category.id)}` : '';
  return request<AdminCategory>(`/api/admin/menu/categories${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(category),
  });
}

export function deleteCategory(id: string): Promise<unknown> {
  return request(`/api/admin/menu/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/**
 * Rasmni yuklaydi. Fayl backend orqali BAZAGA yoziladi, shuning uchun
 * Render qayta ishga tushganda ham yo'qolmaydi.
 */
export async function uploadImage(file: File): Promise<{ id: string; url: string; byteSize: number }> {
  if (!file.type.startsWith('image/')) {
    throw new AdminError('Faqat rasm fayli yuklanadi (JPEG, PNG, WebP, GIF, AVIF)', 'UNSUPPORTED_TYPE');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new AdminError(`Rasm juda katta: ${(file.size / 1024 / 1024).toFixed(1)} MB. Chegara — 4 MB.`, 'TOO_LARGE');
  }

  return request<{ id: string; url: string; byteSize: number }>('/api/admin/images', {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
  });
}

/** Rasm manzilini to'liq (ko'rsatish mumkin bo'lgan) holga keltiradi. */
export function imageSrc(url: string | null | undefined): string {
  const value = String(url || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_BASE}${value}`;
}
