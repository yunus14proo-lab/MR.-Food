'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { formatPrice } from '@/lib/format';
import { useT } from '@/store/langStore';
import type { DataSource, Order } from '@/types';

interface OrderSuccessProps {
  order: Order;
  source: DataSource;
  onNewOrder: () => void;
}

export function OrderSuccess({ order, source, onNewOrder }: OrderSuccessProps) {
  const router = useRouter();
  const { t, money } = useT();

  return (
    <div className="animate-fade-up space-y-4 pt-6">
      <div className="flex flex-col items-center text-center">
        <div className="animate-pop mb-4 flex h-24 w-24 items-center justify-center rounded-5xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-[46px] shadow-lift">
          ✅
        </div>
        <h1 className="mb-1.5 text-[24px] font-black leading-tight tracking-tight">Buyurtma qabul qilindi!</h1>
        <p className="max-w-xs text-[14px] leading-relaxed text-muted">
          {t('success.willCall')} 🍕
        </p>
      </div>

      <GlassCard className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-muted">Buyurtma raqami</span>
          <span className="rounded-2xl bg-brand-500/15 px-3 py-1 text-[14px] font-black text-brand-600 dark:text-brand-300">
            {order.publicId}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-muted">Holat</span>
          <span className="text-[13.5px] font-bold">
            {order.statusEmoji} {order.statusLabel}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-muted">{t('success.delivery')}</span>
          <span className="text-[13.5px] font-bold text-emerald-600 dark:text-emerald-400">
            {order.totals.deliveryFee === 0 ? t('common.free') : money(order.totals.deliveryFee)}
          </span>
        </div>

        <div className="border-t border-white/50 pt-2 dark:border-white/10">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold">{t('success.total')}</span>
            <span className="text-[19px] font-black">{money(order.totals.total)}</span>
          </div>
        </div>
      </GlassCard>

      <GlassCard padded>
        <p className="mb-2 text-[13px] font-bold">Buyurtma tarkibi</p>
        <ul className="space-y-1.5">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 text-[13px]">
              <span className="min-w-0">
                <span className="font-semibold">{item.name}</span>
                {item.sizeLabel && <span className="text-muted"> · {item.sizeLabel}</span>}
                {item.isBump && <span className="text-brand-500"> · taklif</span>}
                <span className="text-muted"> × {item.quantity}</span>
              </span>
              <span className="shrink-0 font-bold">{money(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </GlassCard>

      {source === 'mock' && (
        <p className="rounded-3xl bg-amber-400/15 px-4 py-3 text-[12.5px] font-semibold text-amber-700 dark:text-amber-300">
          Demo rejimi: backend ulanmagan, shuning uchun buyurtma faqat shu qurilmada saqlandi va oshxona guruhiga
          yuborilmadi. <code>NEXT_PUBLIC_API_URL</code> ni to‘ldirsangiz haqiqiy buyurtma ketadi.
        </p>
      )}

      <div className="flex gap-3 pb-2">
        <Button variant="glass" size="lg" className="flex-1" onClick={() => router.push('/')}>
          Bosh sahifa
        </Button>
        <Button size="lg" className="flex-1" onClick={onNewOrder}>
          Yana buyurtma
        </Button>
      </div>
    </div>
  );
}
