import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Aplikacija (Otiv) živi na https://<korisnik>.github.io/planer/ — adresa ostaje „planer“
// da ikona na početnom zaslonu i podaci na uređaju rade dalje (ADR 0002).
const base = '/planer/';
/** Pozadina aplikacije, boja vlasnika P 1-1 C (ista kao --bijela u stil.css). */
const BIJELA = '#fffef9';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // Nova verzija se preuzme u pozadini i odmah preuzme stranicu.
      // Podaci su u IndexedDB-u, pa ih zamjena verzije ne dira.
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      manifest: {
        name: 'Otiv',
        short_name: 'Otiv',
        description: 'Obaveze, događaji i novac na jednom mjestu.',
        lang: 'hr',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: BIJELA,
        theme_color: BIJELA,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
