'use client';

/**
 * Admin panel — menyuni boshqarish.
 *
 *   /admin  -> kalit bilan kiriladi (ADMIN_API_KEY), kalit brauzerda saqlanadi
 *
 * Imkoniyatlar: kategoriya va taom qo'shish/tahrirlash/o'chirish,
 * rasm yuklash (fayl -> bazaga) yoki tayyor rasm URL'ini biriktirish,
 * pizza uchun 4 o'lchamli narxlar.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';

import { ProductEditor } from '@/components/admin/ProductEditor';
import { Button } from '@/components/ui/Button';
import { GlassCard, SectionTitle } from '@/components/ui/GlassCard';
import { useMounted } from '@/hooks';
import { formatPrice } from '@/lib/format';
import {
  AdminError,
  deleteProduct,
  fetchAdminMenu,
  getKey,
  imageSrc,
  saveCategory,
  setKey,
  type AdminCategory,
  type AdminMenu,
  type AdminProduct,
} from '@/services/admin';

type Draft = { product: AdminProduct | null; categoryId: string } | null;

export default function AdminPage() {
  const mounted = useMounted();

  const [keyInput, setKeyInput] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [menu, setMenu] = useState<AdminMenu | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(null);
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminMenu();
      setMenu(data);
      setAuthorized(true);
      setOpenCategory((current) => current ?? data.categories[0]?.id ?? null);
    } catch (caught) {
      const message = caught instanceof AdminError ? caught.message : 'Noma’lum xato';
      setError(message);
      if (caught instanceof AdminError && (caught.status === 401 || caught.status === 503)) {
        setAuthorized(false);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const saved = getKey();
    setKeyInput(saved);
    if (saved) void load();
  }, [mounted, load]);

  const stats = useMemo(() => {
    if (!menu) return { categories: 0, products: 0, hidden: 0, withImage: 0 };
    let products = 0;
    let hidden = 0;
    let withImage = 0;
    for (const category of menu.categories) {
      for (const product of category.products) {
        products += 1;
        if (!product.isAvailable) hidden += 1;
        if (product.imageUrl) withImage += 1;
      }
    }
    return { categories: menu.categories.length, products, hidden, withImage };
  }, [menu]);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3500);
  }

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setKey(keyInput.trim());
    await load();
  }

  function handleLogout() {
    setKey('');
    setKeyInput('');
    setAuthorized(false);
    setMenu(null);
  }

  async function handleDeleteProduct(product: AdminProduct) {
    const confirmed = window.confirm(`"${product.name}" taomi o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`);
    if (!confirmed) return;
    try {
      await deleteProduct(product.id);
      flash(`"${product.name}" o‘chirildi`);
      await load();
    } catch (caught) {
      setError(caught instanceof AdminError ? caught.message : 'O‘chirib bo‘lmadi');
    }
  }

  async function handleToggleCategory(category: AdminCategory) {
    try {
      await saveCategory({ ...category, isActive: !category.isActive });
      flash(category.isActive ? `"${category.name}" yashirildi` : `"${category.name}" ko‘rsatiladi`);
      await load();
    } catch (caught) {
      setError(caught instanceof AdminError ? caught.message : 'Saqlab bo‘lmadi');
    }
  }

  if (!mounted) return null;

  /* ------------------------------ Kirish ------------------------------ */

  if (!authorized) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
        <GlassCard strong>
          <h1 className="text-2xl font-extrabold tracking-tight">MR. FooD — Admin</h1>
          <p className="mt-1 text-sm opacity-70">Menyuni boshqarish uchun kalitni kiriting.</p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input
              type="password"
              value={keyInput}
              onChange={(event) => setKeyInput(event.target.value)}
              placeholder="ADMIN_API_KEY"
              autoComplete="current-password"
              className="w-full rounded-2xl border border-black/10 bg-white/70 px-4 py-3 text-[15px] outline-none focus:border-brand-500 dark:border-white/15 dark:bg-white/5"
            />
            <Button type="submit" fullWidth loading={loading} disabled={!keyInput.trim()}>
              Kirish
            </Button>
          </form>

          {error ? (
            <p className="mt-4 rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</p>
          ) : null}

          <p className="mt-5 text-xs leading-relaxed opacity-60">
            Kalit Render’dagi <code className="font-mono">ADMIN_API_KEY</code> qiymati bilan bir xil bo‘lishi kerak.
            U faqat shu brauzerda saqlanadi.
          </p>
        </GlassCard>
      </main>
    );
  }

  /* ------------------------------ Panel ------------------------------- */

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Menyu boshqaruvi</h1>
          <p className="mt-0.5 text-sm opacity-70">
            {stats.categories} kategoriya · {stats.products} taom
            {stats.hidden > 0 ? ` · ${stats.hidden} yashirilgan` : ''}
            {` · ${stats.withImage} rasmli`}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          Chiqish
        </Button>
      </header>

      {menu && !menu.editable ? (
        <GlassCard className="mt-4 border border-amber-500/30">
          <p className="text-sm">
            <strong>Menyu hozir tahrirlanmaydi.</strong> Ma’lumotlar bazasi ulanmagan, shuning uchun menyu statik
            fayldan o‘qilmoqda. Render’da <code className="font-mono">DATABASE_URL</code> ni tekshiring.
          </p>
        </GlassCard>
      ) : null}

      {notice ? (
        <div className="mt-4 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          {notice}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="shrink-0 underline">
            yopish
          </button>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => setDraft({ product: null, categoryId: openCategory ?? menu?.categories[0]?.id ?? '' })}
          disabled={!menu?.editable || !menu?.categories.length}
        >
          + Yangi taom
        </Button>
        <Button size="sm" variant="glass" onClick={() => void load()} loading={loading}>
          Yangilash
        </Button>
      </div>

      {/* Kategoriyalar */}
      <div className="mt-5 space-y-3">
        {menu?.categories.map((category) => {
          const isOpen = openCategory === category.id;
          return (
            <GlassCard key={category.id} padded={false} className="overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenCategory(isOpen ? null : category.id)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
              >
                <span className="text-xl">{category.emoji || '🍽️'}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{category.name}</span>
                  <span className="block text-xs opacity-60">
                    {category.products.length} taom
                    {!category.isActive ? ' · yashirilgan' : ''}
                  </span>
                </span>
                <span className="text-sm opacity-50">{isOpen ? '▲' : '▼'}</span>
              </button>

              {isOpen ? (
                <div className="border-t border-black/5 px-4 py-3 dark:border-white/10">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="glass" onClick={() => setDraft({ product: null, categoryId: category.id })}>
                      + Taom qo‘shish
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => void handleToggleCategory(category)}>
                      {category.isActive ? 'Yashirish' : 'Ko‘rsatish'}
                    </Button>
                  </div>

                  {category.products.length === 0 ? (
                    <p className="py-3 text-sm opacity-60">Bu kategoriyada hali taom yo‘q.</p>
                  ) : (
                    <ul className="divide-y divide-black/5 dark:divide-white/10">
                      {category.products.map((product) => (
                        <li key={product.id} className="flex items-center gap-3 py-2.5">
                          <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-black/5 dark:bg-white/10">
                            {product.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={imageSrc(product.imageUrl)}
                                alt=""
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center text-lg opacity-40">
                                🍽️
                              </span>
                            )}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-medium">
                              {product.name}
                              {!product.isAvailable ? <span className="ml-2 text-xs opacity-50">(yashirilgan)</span> : null}
                            </span>
                            <span className="block text-xs opacity-60">
                              {product.variants.length > 0
                                ? `${product.variants.length} o‘lcham · ${formatPrice(
                                    Math.min(...product.variants.map((v) => v.price))
                                  )} dan`
                                : formatPrice(product.price ?? 0)}
                            </span>
                          </span>

                          <span className="flex shrink-0 gap-1.5">
                            <Button
                              size="sm"
                              variant="glass"
                              onClick={() => setDraft({ product, categoryId: category.id })}
                            >
                              Tahrirlash
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => void handleDeleteProduct(product)}>
                              🗑
                            </Button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </GlassCard>
          );
        })}
      </div>

      {menu?.categories.length === 0 ? (
        <GlassCard className="mt-4">
          <SectionTitle title="Menyu bo‘sh" subtitle="Avval kategoriya qo‘shing" />
        </GlassCard>
      ) : null}

      {draft ? (
        <ProductEditor
          product={draft.product}
          categoryId={draft.categoryId}
          categories={menu?.categories ?? []}
          sizeTemplate={menu?.sizeTemplate ?? []}
          onClose={() => setDraft(null)}
          onSaved={async (message) => {
            setDraft(null);
            flash(message);
            await load();
          }}
        />
      ) : null}
    </main>
  );
}
