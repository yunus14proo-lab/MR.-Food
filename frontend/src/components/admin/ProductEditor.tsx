'use client';

/**
 * Taom qo'shish / tahrirlash oynasi.
 *
 * Rasm ikki yo'l bilan biriktiriladi:
 *   1) Fayl yuklash  -> backend uni BAZAGA yozadi (/api/images/<id>).
 *      Render qayta ishga tushganda disk tozalanadi, baza esa qoladi —
 *      shuning uchun rasm yo'qolmaydi.
 *   2) Tayyor rasm manzilini (https://...) qo'lda kiritish.
 */

import { useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/BottomSheet';
import {
  AdminError,
  imageSrc,
  saveProduct,
  uploadImage,
  type AdminCategory,
  type AdminProduct,
  type AdminVariant,
} from '@/services/admin';

type SizeTemplate = Array<{ id: string; label: string; shortLabel?: string; diameter?: string; slices?: number }>;

interface Props {
  product: AdminProduct | null;
  categoryId: string;
  categories: AdminCategory[];
  sizeTemplate: SizeTemplate;
  onClose: () => void;
  onSaved: (message: string) => void | Promise<void>;
}

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-white/70 px-4 py-3 text-[15px] outline-none focus:border-brand-500 dark:border-white/15 dark:bg-white/5';

export function ProductEditor({ product, categoryId, categories, sizeTemplate, onClose, onSaved }: Props) {
  const isNew = !product;
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(product?.name ?? '');
  const [nameRu, setNameRu] = useState(product?.nameRu ?? '');
  const [nameEn, setNameEn] = useState(product?.nameEn ?? '');
  const [descriptionRu, setDescriptionRu] = useState(product?.descriptionRu ?? '');
  const [descriptionEn, setDescriptionEn] = useState(product?.descriptionEn ?? '');
  const [category, setCategory] = useState(product?.categoryId ?? categoryId);
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(product?.price != null ? String(product.price) : '');
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? '');
  const [isAvailable, setIsAvailable] = useState(product?.isAvailable ?? true);
  const [sortOrder, setSortOrder] = useState(String(product?.sortOrder ?? 99));

  const [useSizes, setUseSizes] = useState((product?.variants?.length ?? 0) > 0);
  const [variants, setVariants] = useState<AdminVariant[]>(
    product?.variants?.length
      ? product.variants.map((v) => ({ ...v }))
      : sizeTemplate.map((size) => ({
          sizeId: size.id,
          label: size.label,
          shortLabel: size.shortLabel ?? '',
          diameter: size.diameter ?? '',
          slices: size.slices ?? null,
          price: 0,
        }))
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function updateVariant(index: number, patch: Partial<AdminVariant>) {
    setVariants((current) => current.map((variant, i) => (i === index ? { ...variant, ...patch } : variant)));
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded = await uploadImage(file);
      setImageUrl(uploaded.url);
    } catch (caught) {
      setError(caught instanceof AdminError ? caught.message : 'Rasm yuklanmadi');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleSave() {
    setError(null);
    setFieldErrors({});
    setSaving(true);
    try {
      await saveProduct({
        id: product?.id,
        categoryId: category,
        name: name.trim(),
        description: description.trim(),
        nameRu: nameRu.trim(),
        nameEn: nameEn.trim(),
        descriptionRu: descriptionRu.trim(),
        descriptionEn: descriptionEn.trim(),
        price: useSizes ? null : Number.parseInt(price, 10),
        imageUrl: imageUrl.trim() || null,
        isAvailable,
        sortOrder: Number.parseInt(sortOrder, 10) || 99,
        variants: useSizes
          ? variants.map((variant) => ({ ...variant, price: Number(variant.price) || 0 }))
          : [],
      });
      await onSaved(isNew ? `"${name.trim()}" qo‘shildi` : `"${name.trim()}" saqlandi`);
    } catch (caught) {
      if (caught instanceof AdminError) {
        setError(caught.message);
        if (caught.details) {
          const map: Record<string, string> = {};
          for (const detail of caught.details) if (detail.field) map[detail.field] = detail.message;
          setFieldErrors(map);
        }
      } else {
        setError('Saqlanmadi');
      }
    } finally {
      setSaving(false);
    }
  }

  const preview = imageSrc(imageUrl);

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={isNew ? 'Yangi taom' : 'Taomni tahrirlash'}
      footer={
        <div className="flex gap-2">
          <Button variant="glass" onClick={onClose} className="flex-1">
            Bekor qilish
          </Button>
          <Button onClick={() => void handleSave()} loading={saving} disabled={uploading} className="flex-[2]">
            Saqlash
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error ? (
          <p className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}

        {/* ------------------------------ Rasm ------------------------------ */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Rasm</label>

          <div className="flex items-start gap-3">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-black/5 dark:bg-white/10">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-2xl opacity-40">🍽️</span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={(event) => void handleFile(event.target.files?.[0])}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="glass"
                  type="button"
                  loading={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  Fayl yuklash
                </Button>
                {imageUrl ? (
                  <Button size="sm" variant="ghost" type="button" onClick={() => setImageUrl('')}>
                    Olib tashlash
                  </Button>
                ) : null}
              </div>

              <input
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="yoki rasm manzili: https://..."
                className={inputClass}
              />
              <p className="text-xs opacity-60">
                Yuklangan rasm bazada saqlanadi — Render qayta ishga tushganda yo‘qolmaydi. Chegara: 4 MB.
              </p>
            </div>
          </div>
        </div>

        {/* ------------------------------ Nomi ------------------------------ */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Nomi</label>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Masalan: Pizza Margarita"
            className={inputClass}
          />
          {fieldErrors.name ? <p className="mt-1 text-xs text-red-500">{fieldErrors.name}</p> : null}
          {isNew ? <p className="mt-1 text-xs opacity-60">ID nomdan avtomatik hosil qilinadi.</p> : null}
        </div>

        {/* --------------------------- Kategoriya --------------------------- */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Kategoriya</label>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.emoji} {item.name}
              </option>
            ))}
          </select>
          {fieldErrors.categoryId ? <p className="mt-1 text-xs text-red-500">{fieldErrors.categoryId}</p> : null}
        </div>

        {/* ----------------------------- Tavsif ----------------------------- */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Tavsif</label>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="Qisqa tavsif — mijoz kartochkada ko‘radi"
            className={`${inputClass} resize-none`}
          />
        </div>

        {/* --------------------------- Tarjimalar --------------------------- */}
        <details className="rounded-2xl border border-black/10 p-3 dark:border-white/15">
          <summary className="cursor-pointer text-sm font-medium">
            Tarjimalar (RU / EN)
            {nameRu || nameEn ? <span className="ml-2 text-xs opacity-60">to‘ldirilgan</span> : null}
          </summary>
          <p className="mt-2 text-xs opacity-60">
            Bo‘sh qoldirsangiz, boshqa tillarda ham o‘zbekcha matn ko‘rsatiladi.
          </p>

          <div className="mt-3 space-y-2">
            <input
              value={nameRu}
              onChange={(event) => setNameRu(event.target.value)}
              placeholder="Название (RU)"
              className={inputClass}
            />
            <textarea
              value={descriptionRu}
              onChange={(event) => setDescriptionRu(event.target.value)}
              rows={2}
              placeholder="Описание (RU)"
              className={`${inputClass} resize-none`}
            />
            <input
              value={nameEn}
              onChange={(event) => setNameEn(event.target.value)}
              placeholder="Name (EN)"
              className={inputClass}
            />
            <textarea
              value={descriptionEn}
              onChange={(event) => setDescriptionEn(event.target.value)}
              rows={2}
              placeholder="Description (EN)"
              className={`${inputClass} resize-none`}
            />
          </div>
        </details>

        {/* ----------------------------- Narxlar ---------------------------- */}
        <div className="rounded-2xl border border-black/10 p-3 dark:border-white/15">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={useSizes}
              onChange={(event) => setUseSizes(event.target.checked)}
              className="h-5 w-5 accent-[color:var(--brand-500,#f97316)]"
            />
            <span className="text-sm font-medium">O‘lchamlari bor (pizza kabi)</span>
          </label>

          {useSizes ? (
            <div className="mt-3 space-y-2">
              {variants.map((variant, index) => (
                <div key={`${variant.sizeId}-${index}`} className="flex items-center gap-2">
                  <input
                    value={variant.label}
                    onChange={(event) => updateVariant(index, { label: event.target.value })}
                    placeholder="O‘lcham"
                    className={`${inputClass} flex-1`}
                  />
                  <input
                    value={String(variant.price ?? '')}
                    onChange={(event) =>
                      updateVariant(index, { price: Number.parseInt(event.target.value, 10) || 0 })
                    }
                    inputMode="numeric"
                    placeholder="Narx"
                    className={`${inputClass} w-32`}
                  />
                  <button
                    type="button"
                    onClick={() => setVariants((current) => current.filter((_, i) => i !== index))}
                    className="shrink-0 px-1 text-lg opacity-50"
                    aria-label="O‘lchamni o‘chirish"
                  >
                    🗑
                  </button>
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                type="button"
                onClick={() =>
                  setVariants((current) => [
                    ...current,
                    { sizeId: `olcham-${current.length + 1}`, label: '', price: 0 },
                  ])
                }
              >
                + O‘lcham qo‘shish
              </Button>
            </div>
          ) : (
            <div className="mt-3">
              <input
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                inputMode="numeric"
                placeholder="Narx, so‘m (masalan: 25000)"
                className={inputClass}
              />
              {fieldErrors.price ? <p className="mt-1 text-xs text-red-500">{fieldErrors.price}</p> : null}
            </div>
          )}
        </div>

        {/* ---------------------------- Qo'shimcha --------------------------- */}
        <div className="flex items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(event) => setIsAvailable(event.target.checked)}
              className="h-5 w-5 accent-[color:var(--brand-500,#f97316)]"
            />
            <span className="text-sm font-medium">Menyuda ko‘rsatilsin</span>
          </label>

          <label className="ml-auto flex items-center gap-2">
            <span className="text-sm opacity-70">Tartib</span>
            <input
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              inputMode="numeric"
              className={`${inputClass} w-20`}
            />
          </label>
        </div>
      </div>
    </BottomSheet>
  );
}
