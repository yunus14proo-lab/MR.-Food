/**
 * MR_FOOD_STATIC_EXPORT=true bo'lsa — Next.js statik HTML'ga eksport qilinadi
 * (`out/` papkasi) va uni backend (Express) o'zi tarqatadi. Shunda Mini App
 * va API bitta domenda bo'ladi: CORS kerak emas, alohida hosting kerak emas.
 * `npm run dev` va oddiy `npm run build` bunga ta'sir qilmaydi.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_DIR = path.dirname(fileURLToPath(import.meta.url));

const isStaticExport = process.env.MR_FOOD_STATIC_EXPORT === 'true';

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(isStaticExport ? { output: 'export', images: { unoptimized: true } } : {}),
  reactStrictMode: true,
  // Telegram Mini App ichida sahifa iframe'da ochiladi — qo'shimcha header shart emas.
  poweredByHeader: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  /**
   * `@/...` qisqartmasi tsconfig.json dagi `paths` orqali ham ishlaydi, lekin
   * uni shu yerda ham aniq belgilaymiz: shunda yo'l hal qilinishi tsconfig
   * o'qilishiga umuman bog'liq bo'lmaydi (Linux build'da ishonchliroq).
   */
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.join(PROJECT_DIR, 'src'),
    };
    return config;
  },
};

export default nextConfig;
