import type { Metadata, Viewport } from 'next';
import Script from 'next/script';

import { AppProviders } from '@/app/providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'MR. FooD — Buyurtma',
  description:
    "Issiq va sersuv pizzalar, mazali burgerlar, lavashlar. Yetkazib berish 5 000 so'm, 100 000 so'mdan bepul.",
  applicationName: 'MR. FooD',
  manifest: undefined,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#FF4423',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        {/* Telegram WebApp SDK — sahifa kodidan oldin yuklanadi */}
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
