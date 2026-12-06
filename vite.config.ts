import { fileURLToPath, URL } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig } from 'vite';

const alias = {
  '@client': fileURLToPath(new URL('./src/client', import.meta.url)),
  '@worker': fileURLToPath(new URL('./src/worker', import.meta.url)),
  '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
};

// Módulos que el JS inicial del sitio público ya necesita (ver `pnpm analyze`). Solo deben
// entrar aquí cosas que la portada carga sí o sí: lo demás se bajaría sin usarse.
const PUBLIC_CORE = [
  /\/node_modules\/(react|react-dom|scheduler|react-router|@tanstack\/(react-query|query-core)|tailwind-merge|clsx|class-variance-authority|simple-icons)\//,
  /\/node_modules\/@radix-ui\/react-(slot|compose-refs)\//,
  /\/node_modules\/lucide-react\/dist\/esm\/(?!icons\/)/,
  /\/node_modules\/lucide-react\/dist\/esm\/icons\/(mail|phone|globe|loader-circle|briefcase-business|link)\.mjs$/,
  /\/src\/shared\/(errors|money|tenant|color)\.ts$/,
  /\/src\/client\/lib\/(api-error|messages|utils|brand)\.ts$/,
  /\/src\/client\/app\/tenant-context\.tsx$/,
  /\/src\/client\/components\/(ui\/button|common\/SocialIcon)\.tsx$/,
];
const isPublicCore = (id: string) => PUBLIC_CORE.some((re) => re.test(id.replaceAll('\\', '/')));

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    cloudflare(),
    // `pnpm analyze` → dist/stats.html (verifica que el bundle público no cargue admin).
    mode === 'analyze' && visualizer({ filename: 'dist/stats.html', gzipSize: true, template: 'treemap' }),
  ],
  resolve: { alias },
  // Dependencias de los chunks lazy (admin, consola, auth): pre-optimizarlas evita que Vite
  // las descubra al navegar y recargue la página en desarrollo.
  optimizeDeps: {
    include: [
      '@supabase/supabase-js',
      'react-hook-form',
      '@hookform/resolvers/zod',
      'zod',
      '@tanstack/react-table',
      '@tanstack/react-query',
      'radix-ui',
      'sonner',
      'date-fns',
      'date-fns/locale/es',
      '@date-fns/tz',
      'lucide-react',
      '@dnd-kit/core',
      '@dnd-kit/sortable',
      '@dnd-kit/utilities',
      'react-easy-crop',
      'browser-image-compression',
      'react-markdown',
      'rehype-sanitize',
      'cmdk',
      'simple-icons',
      'react-day-picker',
    ],
  },
  server: {
    port: 5273,
    strictPort: true,
    // `*.localhost` resuelve a 127.0.0.1 en Chrome/Edge/Firefox (00 §4).
    allowedHosts: ['.localhost'],
  },
  // `pnpm preview` (build de producción con el Worker en workerd): Lighthouse CI (fase 13).
  preview: { port: 4273, strictPort: true, allowedHosts: ['.localhost'] },
  environments: {
    client: {
      build: {
        rolldownOptions: {
          // Rolldown separa en chunks propios los módulos que comparten la entrada y las rutas
          // lazy: el sitio público bajaba 18 archivos, ~8 KiB solo en cabeceras HTTP (fase 14).
          // Lo que el sitio público carga siempre va junto en `core`; el panel también lo usa.
          output: { codeSplitting: { groups: [{ name: 'core', test: isPublicCore }] } },
        },
      },
    },
  },
}));
