'use client';

import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { useTelegramUser } from '@/hooks';
import { cn } from '@/lib/cn';
import { formatPhone, formatPrice, isValidPhone, phoneDigits, toApiPhone } from '@/lib/format';
import { amountUntilFree, deliveryConfig, deliveryFeeFor } from '@/lib/delivery';
import { hapticNotify } from '@/lib/telegram';
import { useT } from '@/store/langStore';
import { submitOrder } from '@/services/api';
import { selectBumpTotal, selectGoodsTotal, selectItemsTotal, useCartStore } from '@/store/cartStore';
import { useMenuStore } from '@/store/menuStore';
import { useOrderStore } from '@/store/orderStore';
import { useUiStore } from '@/store/uiStore';
import { ApiError, type CreateOrderPayload, type DataSource, type Order } from '@/types';

type FieldErrors = Partial<Record<'name' | 'phone' | 'address' | 'general', string>>;

interface CheckoutFormProps {
  onSuccess: (order: Order, source: DataSource) => void;
}

export function CheckoutForm({ onSuccess }: CheckoutFormProps) {
  const menu = useMenuStore((state) => state.menu);
  const { user, initData } = useTelegramUser();

  const lines = useCartStore((state) => state.lines);
  const bump = useCartStore((state) => state.bump);
  const customer = useCartStore((state) => state.customer);
  const setCustomer = useCartStore((state) => state.setCustomer);
  const clearCart = useCartStore((state) => state.clear);

  const itemsTotal = useCartStore(selectItemsTotal);
  const bumpTotal = useCartStore(selectBumpTotal);
  const goodsTotal = useCartStore(selectGoodsTotal);

  const remember = useOrderStore((state) => state.remember);
  const showToast = useUiStore((state) => state.showToast);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Telegram profilidan ismni bir marta oldindan to'ldiramiz
  useEffect(() => {
    if (!user || customer.name) return;
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ');
    if (name) setCustomer({ name });
  }, [user, customer.name, setCustomer]);

  const paymentMethods = menu?.paymentMethods ?? [
    { id: 'cash', name: 'Naqd pul' },
    { id: 'card', name: 'Karta (kuryerga)' },
    { id: 'click', name: 'Click / Payme' },
  ];

  const { t, money } = useT();
  const isDelivery = customer.deliveryType === 'delivery';

  // Yetkazib berish narxi: summa chegaradan kam bo'lsa belgilangan narx,
  // aks holda bepul. Olib ketishda — doimo 0. Server ham AYNAN shunday
  // hisoblaydi, shuning uchun mijoz ko'rgan summa bilan farq bo'lmaydi.
  const delivery = deliveryConfig(menu);
  const deliveryFee = deliveryFeeFor(goodsTotal, delivery, customer.deliveryType);
  const untilFree = isDelivery ? amountUntilFree(goodsTotal, delivery) : 0;
  const total = goodsTotal + deliveryFee;

  /** Mahsulot izohlari backend'ga umumiy izoh sifatida yuboriladi. */
  const combinedComment = useMemo(() => {
    const lineNotes = lines
      .filter((line) => line.options.length > 0 || line.note)
      .map((line) => {
        const label = line.sizeLabel ? `${line.name} (${line.sizeLabel})` : line.name;
        const details = [line.options.join(', '), line.note].filter(Boolean).join(' — ');
        return `${label}: ${details}`;
      });

    return [customer.comment.trim(), ...lineNotes].filter(Boolean).join(' | ').slice(0, 500);
  }, [lines, customer.comment]);

  const validate = (): boolean => {
    const next: FieldErrors = {};
    if (customer.name.trim().length < 2) next.name = 'Ismingizni kiriting';
    if (!isValidPhone(customer.phone)) next.phone = 'Telefon raqamni to‘liq kiriting';
    if (isDelivery && customer.address.trim().length < 5) next.address = 'Yetkazib berish manzilini kiriting';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (lines.length === 0) return;
    if (!validate()) {
      hapticNotify('error');
      return;
    }

    setSubmitting(true);
    setErrors({});

    const payload: CreateOrderPayload = {
      items: lines.map((line) => ({
        productId: line.productId,
        sizeId: line.sizeId,
        quantity: line.quantity,
      })),
      orderBump: bump ? { offerId: bump.offerId, quantity: bump.quantity } : null,
      customer: {
        ...customer,
        name: customer.name.trim(),
        phone: toApiPhone(customer.phone),
        address: isDelivery ? customer.address.trim() : '',
        landmark: customer.landmark.trim(),
        comment: combinedComment,
      },
      total,
      initData: initData || undefined,
      telegramUser: user
        ? { id: user.id, username: user.username, first_name: user.first_name, last_name: user.last_name }
        : null,
      source: 'mini-app',
    };

    try {
      const result = await submitOrder(payload);
      remember(result.order, result.source);
      clearCart();
      hapticNotify('success');
      onSuccess(result.order, result.source);
    } catch (error) {
      hapticNotify('error');

      if (error instanceof ApiError) {
        const fieldErrors: FieldErrors = {};
        for (const detail of error.details ?? []) {
          if (detail.field?.includes('name')) fieldErrors.name = detail.message;
          else if (detail.field?.includes('phone')) fieldErrors.phone = detail.message;
          else if (detail.field?.includes('address')) fieldErrors.address = detail.message;
        }
        if (Object.keys(fieldErrors).length === 0) fieldErrors.general = error.message;
        setErrors(fieldErrors);
        showToast(error.message, 'error');
      } else {
        setErrors({ general: 'Buyurtmani yuborib bo‘lmadi. Qayta urinib ko‘ring.' });
        showToast('Buyurtmani yuborib bo‘lmadi', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Yetkazib berish turi */}
      <GlassCard>
        <p className="mb-2 text-[13px] font-bold">{t('checkout.howToGet')}</p>
        <div className="grid grid-cols-2 gap-2">
          {(menu?.delivery.types ?? [{ id: 'delivery', name: 'Yetkazib berish' }, { id: 'pickup', name: 'Olib ketish' }]).map(
            (type) => {
              const active = customer.deliveryType === type.id;
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setCustomer({ deliveryType: type.id === 'pickup' ? 'pickup' : 'delivery' })}
                  className={cn(
                    'press rounded-3xl px-3 py-2.5 text-[13px] font-bold transition-all',
                    active
                      ? 'bg-gradient-to-br from-flame-500 to-brand-600 text-white shadow-lift'
                      : 'bg-black/5 text-[color:var(--app-text)] dark:bg-white/10',
                  )}
                >
                  {type.id === 'pickup' ? '🏬' : '🛵'} {type.id === 'pickup' ? t('checkout.pickup') : t('checkout.delivery')}
                </button>
              );
            },
          )}
        </div>
      </GlassCard>

      {/* Mijoz ma'lumotlari */}
      <GlassCard className="space-y-3">
        <p className="text-[13px] font-bold">{t('checkout.yourDetails')}</p>

        <Field label={t('checkout.name')} error={errors.name}>
          <input
            value={customer.name}
            onChange={(event) => setCustomer({ name: event.target.value.slice(0, 80) })}
            placeholder={t('checkout.namePlaceholder')}
            className="w-full bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-300"
          />
        </Field>

        <Field label={t('checkout.phone')} error={errors.phone}>
          <div className="flex items-center gap-1.5">
            <span className="shrink-0 text-[14.5px] font-semibold text-muted">+998</span>
            <input
              value={formatPhone(customer.phone).replace('+998 ', '')}
              onChange={(event) => setCustomer({ phone: phoneDigits(event.target.value) })}
              inputMode="tel"
              placeholder={t('checkout.phonePh')}
              className="w-full bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-300"
            />
          </div>
        </Field>

        {isDelivery && (
          <>
            <Field label={t('checkout.address')} error={errors.address}>
              <input
                value={customer.address}
                onChange={(event) => setCustomer({ address: event.target.value.slice(0, 200) })}
                placeholder={t('checkout.addressPh')}
                className="w-full bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-300"
              />
            </Field>

            <Field label={t('checkout.landmark')}>
              <input
                value={customer.landmark}
                onChange={(event) => setCustomer({ landmark: event.target.value.slice(0, 120) })}
                placeholder={t('checkout.landmarkPh')}
                className="w-full bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-300"
              />
            </Field>
          </>
        )}

        <Field label={t('checkout.comment')}>
          <textarea
            value={customer.comment}
            onChange={(event) => setCustomer({ comment: event.target.value.slice(0, 300) })}
            rows={2}
            placeholder={t('checkout.commentPh')}
            className="w-full resize-none bg-transparent text-[14.5px] font-medium outline-none placeholder:text-ink-300"
          />
        </Field>
      </GlassCard>

      {/* To'lov usuli */}
      <GlassCard>
        <p className="mb-2 text-[13px] font-bold">{t('checkout.payment')}</p>
        <div className="flex flex-wrap gap-2">
          {paymentMethods.map((method) => {
            const active = customer.paymentMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => setCustomer({ paymentMethod: method.id as 'cash' | 'card' | 'click' })}
                className={cn(
                  'press rounded-3xl px-3.5 py-2 text-[12.5px] font-bold transition-all',
                  active
                    ? 'bg-gradient-to-br from-flame-500 to-brand-600 text-white shadow-lift'
                    : 'bg-black/5 text-[color:var(--app-text)] dark:bg-white/10',
                )}
              >
                {active ? '✓ ' : ''}
                {t('payment.' + method.id) !== 'payment.' + method.id ? t('payment.' + method.id) : method.name}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Hisob-kitob */}
      <GlassCard className="space-y-2">
        <Row label={t('cart.items')} value={money(itemsTotal)} />
        {bumpTotal > 0 && <Row label={t('bump.add')} value={money(bumpTotal)} />}
        <Row
          label={isDelivery ? t('cart.delivery') : t('checkout.pickup')}
          value={deliveryFee === 0 ? `${t('common.free')} 🎉` : money(deliveryFee)}
          valueClassName={deliveryFee === 0 ? 'text-emerald-600 dark:text-emerald-400' : undefined}
        />
        {untilFree > 0 && (
          <p className="pt-0.5 text-[12px] font-medium text-muted">
            {t('cart.freeDeliveryLeft', { amount: money(untilFree) })}
          </p>
        )}
        <div className="mt-1 border-t border-white/50 pt-2 dark:border-white/10">
          <Row label={t('cart.total')} value={money(total)} bold />
        </div>
      </GlassCard>

      {errors.general && (
        <p className="rounded-3xl bg-red-500/10 px-4 py-3 text-[13px] font-semibold text-red-600 dark:text-red-400">
          {errors.general}
        </p>
      )}

      <div className="safe-bottom pb-2 pt-1">
        <Button size="lg" fullWidth loading={submitting} onClick={handleSubmit}>
          <span className="flex w-full items-center justify-between gap-3">
            <span>{t('checkout.submit')}</span>
            <span className="rounded-2xl bg-white/20 px-2.5 py-1 text-[13px] font-extrabold">{money(total)}</span>
          </span>
        </Button>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11.5px] font-bold uppercase tracking-wide text-muted">{label}</span>
      <span
        className={cn(
          'block rounded-3xl bg-black/5 px-4 py-2.5 transition-colors dark:bg-white/10',
          error && 'ring-1 ring-red-400',
        )}
      >
        {children}
      </span>
      {error && <span className="mt-1 block text-[11.5px] font-semibold text-red-500">{error}</span>}
    </label>
  );
}

function Row({
  label,
  value,
  bold = false,
  valueClassName,
}: {
  label: string;
  value: string;
  bold?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={cn('text-[13px]', bold ? 'font-bold' : 'text-muted')}>{label}</span>
      <span className={cn(bold ? 'text-[17px] font-black' : 'text-[13.5px] font-bold', valueClassName)}>{value}</span>
    </div>
  );
}
