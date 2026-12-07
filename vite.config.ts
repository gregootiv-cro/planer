import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Aplikacija živi na https://<korisnik>.github.io/planer/
const base = '/planer/';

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
        name: 'Planer',
        short_name: 'Planer',
        description: 'Obaveze, događaji i novac na jednom mjestu.',
        lang: 'hr',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#1d45e0',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
