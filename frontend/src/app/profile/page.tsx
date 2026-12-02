'use client';

import { Button } from '@/components/ui/Button';
import { GlassCard, SectionTitle } from '@/components/ui/GlassCard';
import { useMounted, useTelegramUser } from '@/hooks';
import { formatDateTime, formatPrice } from '@/lib/format';
import { API_BASE, isApiConfigured } from '@/services/api';
import { useMenuStore } from '@/store/menuStore';
import { LANGUAGES } from '@/lib/i18n';
import { useLangStore, useT } from '@/store/langStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useOrderStore } from '@/store/orderStore';
import { useUiStore } from '@/store/uiStore';

export default function ProfilePage() {
  const { user } = useTelegramUser();
  const mounted = useMounted();
  const { t, lang } = useT();
  const setLang = useLangStore((state) => state.setLang);

  const menu = useMenuStore((state) => state.menu);
  const source = useMenuStore((state) => state.source);
  const fallbackReason = useMenuStore((state) => state.fallbackReason);

  const replayOnboarding = useOnboardingStore((state) => state.replay);
  const history = useOrderStore((state) => state.history);
  const refresh = useOrderStore((state) => state.refresh);
  const clearHistory = useOrderStore((state) => state.clearHistory);
  const showToast = useUiStore((state) => state.showToast);

  return (
    <div className="space-y-5 pt-1">
      {/* Foydalanuvchi */}
      <GlassCard className="flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-flame-500 to-brand-600 text-2xl text-white shadow-lift">
          {user?.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.photo_url} alt={user.first_name ?? 'Profil'} className="h-full w-full object-cover" />
          ) : (
            '👤'
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-black leading-tight">
            {user ? [user.first_name, user.last_name].filter(Boolean).join(' ') || 'Mehmon' : 'Mehmon'}
          </p>
          <p className="truncate text-[12.5px] text-muted">
            {user?.username ? `@${user.username}` : 'Telegram tashqarisida ochilgan'}
          </p>
        </div>
      </GlassCard>

      {/* Buyurtmalar tarixi */}
      <section>
        <SectionTitle
          title="Mening buyurtmalarim"
          subtitle={mounted && history.length > 0 ? `${history.length} ta buyurtma` : 'Hali buyurtma yo‘q'}
          action={
            mounted && history.length > 0 ? (
              <button type="button" onClick={clearHistory} className="press text-[12.5px] font-bold text-muted">
                Tozalash
              </button>
            ) : undefined
          }
        />

        {!mounted || history.length === 0 ? (
          <GlassCard className="text-center">
            <p className="text-[13px] text-muted">Birinchi buyurtmangizdan keyin bu yerda ro‘yxat paydo bo‘ladi.</p>
          </GlassCard>
        ) : (
          <div className="space-y-2.5">
            {history.map((entry) => (
              <GlassCard key={entry.publicId} className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-500/15 text-lg">
                  🧾
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold leading-tight">{entry.publicId}</p>
                  <p className="truncate text-[11.5px] text-muted">
                    {entry.statusLabel} · {entry.itemsCount} ta · {formatDateTime(entry.createdAt)}
                    {entry.source === 'mock' ? ' · demo' : ''}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[14px] font-extrabold">{formatPrice(entry.total)}</p>
                  {isApiConfigured && entry.source === 'api' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await refresh(entry.publicId);
                        showToast('Holat yangilandi', 'info');
                      }}
                      className="press text-[11px] font-bold text-brand-500"
                    >
                      Yangilash
                    </button>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </section>

      {/* Sozlamalar */}
      <section>
        <SectionTitle title={t('profile.title')} />
        <GlassCard className="space-y-3">
          {/* Til tanlovi — yuqoridagi almashtirgich bilan bir xil holatni boshqaradi */}
          <div>
            <p className="mb-1.5 text-[12.5px] font-semibold text-muted">{t('profile.language')}</p>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((item) => {
                const active = item.code === lang;
                return (
                  <button
                    key={item.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void setLang(item.code)}
                    className={[
                      'press rounded-3xl px-3 py-2.5 text-[13px] font-bold transition-all',
                      active
                        ? 'bg-gradient-to-br from-flame-500 to-brand-600 text-white shadow-lift'
                        : 'glass text-[color:var(--app-text)]',
                    ].join(' ')}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Button variant="glass" fullWidth size="lg" onClick={replayOnboarding} leftIcon={<span aria-hidden>🎬</span>}>
            {t('profile.replayOnboarding')}
          </Button>

          <div className="space-y-1.5 rounded-3xl bg-black/5 p-3.5 dark:bg-white/5">
            <InfoRow label={t('profile.delivery')} value={menu?.delivery?.notes?.[lang]?.short ?? menu?.delivery.freeDeliveryNote ?? ''} />
            <InfoRow label={t('profile.workHours')} value={menu?.brand.workHours ?? '09:00 - 23:00'} />
            <InfoRow label={t('nav.catalog')} value={`${menu?.totalItems ?? 0}`} />
            <InfoRow
              label="Ma’lumot manbasi"
              value={source === 'api' ? 'Backend API' : 'Demo (lokal mock)'}
            />
            {isApiConfigured && <InfoRow label="API" value={API_BASE} />}
            {source === 'mock' && fallbackReason && <InfoRow label="Sabab" value={fallbackReason} />}
          </div>

          {menu?.brand.phone && (
            <a
              href={`tel:${menu.brand.phone}`}
              className="press block rounded-3xl bg-gradient-to-br from-flame-500 to-brand-600 px-4 py-3 text-center text-[14px] font-bold text-white shadow-lift"
            >
              📞 {menu.brand.phone}
            </a>
          )}
        </GlassCard>
      </section>

      <p className="pb-2 text-center text-[11px] text-muted">MR. FooD · Telegram Mini App</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-[12px] font-semibold text-muted">{label}</span>
      <span className="break-all text-right text-[12px] font-bold">{value}</span>
    </div>
  );
}
