import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const rawBase = process.env.VITE_BASE_PATH;
const base = rawBase !== undefined
  ? `${rawBase.replace(/\/+$/, '')}/`
  : './';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeManifestIcons: false,
      manifest: {
        id: base,
        name: 'FEMITIENO',
        short_name: 'FEMITIENO',
        description: 'Privacy-first, local-first companion for understanding menstrual cycles, fertility, pregnancy and postpartum recovery.',
        lang: 'en',
        dir: 'ltr',
        theme_color: '#4A1942',
        background_color: '#F8F3EA',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        prefer_related_applications: false,
        categories: ['health', 'lifestyle', 'medical'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
