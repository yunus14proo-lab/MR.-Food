'use client';

import { CategoryGrid, FreeDeliveryBanner, HeroWelcome, PopularRail } from '@/components/home/HomeSections';
import { StoriesRail } from '@/components/home/Stories';
import { SectionTitle } from '@/components/ui/GlassCard';
import { useT } from '@/store/langStore';

export default function HomePage() {
  const { t } = useT();
  return (
    <div className="space-y-6 pt-1">
      <section className="animate-fade-up">
        <StoriesRail />
      </section>

      <section className="animate-fade-up" style={{ animationDelay: '60ms' }}>
        <HeroWelcome />
      </section>

      <section className="animate-fade-up" style={{ animationDelay: '120ms' }}>
        <FreeDeliveryBanner />
      </section>

      <section className="animate-fade-up" style={{ animationDelay: '180ms' }}>
        <SectionTitle title={t('home.categories')} subtitle={t('home.categoriesSub')} />
        <CategoryGrid />
      </section>

      <section className="animate-fade-up" style={{ animationDelay: '240ms' }}>
        <PopularRail />
      </section>
    </div>
  );
}
