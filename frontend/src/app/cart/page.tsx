'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CartItemRow } from '@/components/cart/CartItemRow';
import { CheckoutForm } from '@/components/cart/CheckoutForm';
import { OrderBumpCard } from '@/components/cart/OrderBumpCard';
import { OrderSuccess } from '@/components/cart/OrderSuccess';
import { Button } from '@/components/ui/Button';
import { SectionTitle, Skeleton } from '@/components/ui/GlassCard';
import { useMounted } from '@/hooks';
import { selectItemsCount, useCartStore } from '@/store/cartStore';
import type { DataSource, Order } from '@/types';

export default function CartPage() {
  const router = useRouter();
  const mounted = useMounted();

  const lines = useCartStore((state) => state.lines);
  const count = useCartStore(selectItemsCount);
  const clearCart = useCartStore((state) => state.clear);

  const [placed, setPlaced] = useState<{ order: Order; source: DataSource } | null>(null);

  if (placed) {
    return (
      <OrderSuccess
        order={placed.order}
        source={placed.source}
        onNewOrder={() => {
          setPlaced(null);
          router.push('/catalog');
        }}
      />
    );
  }

  if (!mounted) {
    return (
      <div className="mt-4 space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[96px]" />
        ))}
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mt-16 flex flex-col items-center text-center">
        <span className="animate-float mb-4 text-[64px]" aria-hidden>
          🛒
        </span>
        <h1 className="mb-1.5 text-[20px] font-black tracking-tight">Savatcha bo‘sh</h1>
        <p className="mb-6 max-w-[17rem] text-[13.5px] leading-relaxed text-muted">
          Issiq pizzalar, sersuv burgerlar va mazali lavashlar sizni kutmoqda. Bo‘ston ichida yetkazish bepul!
        </p>
        <Button size="lg" onClick={() => router.push('/catalog')}>
          Menyuni ochish
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5 pt-1">
      <section>
        <SectionTitle
          title="Savatcha"
          subtitle={`${count} ta mahsulot`}
          action={
            <button
              type="button"
              onClick={clearCart}
              className="press text-[12.5px] font-bold text-muted"
            >
              Tozalash
            </button>
          }
        />
        <div className="space-y-2.5">
          {lines.map((line) => (
            <CartItemRow key={line.lineId} line={line} />
          ))}
        </div>
      </section>

      <OrderBumpCard />

      <section>
        <SectionTitle title="Buyurtmani tasdiqlash" subtitle="Ma’lumotlarni to‘ldiring" />
        <CheckoutForm onSuccess={(order, source) => setPlaced({ order, source })} />
      </section>
    </div>
  );
}
