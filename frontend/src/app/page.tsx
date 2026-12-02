'use client';

import { CategoryGrid, FreeDeliveryBanner, HeroWelcome, PopularRail } from '@/components/home/HomeSections';
import { StoriesRail } from '@/components/home/Stories';
import { SectionTitle } from '@/components/ui/GlassCard';

export default function HomePage() {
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
        <SectionTitle title="Kategoriyalar" subtitle="Nimadan boshlaymiz?" />
        <CategoryGrid />
      </section>

      <section className="animate-fade-up" style={{ animationDelay: '240ms' }}>
        <PopularRail />
      </section>
    </div>
  );
}
