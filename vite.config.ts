import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` makes the installable web app (PWA) for phones, tablets and desktops.
// `npm run build:preview` makes one self-contained HTML file with demo data for the in-chat preview.
export default defineConfig(({ mode }) => ({
  plugins:
    mode === 'preview'
      ? [react(), viteSingleFile()]
      : [
          react(),
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg'],
            // The privacy and terms pages are plain HTML, not app routes.
            workbox: { navigateFallbackDenylist: [/^\/(privacy|terms)/] },
            manifest: {
              name: 'Yan Family Calendar',
              short_name: 'Yan Family',
              description: 'A calm, shared calendar for the whole family.',
              theme_color: '#7b5e86',
              background_color: '#f4f3f7',
              display: 'standalone',
              start_url: '/',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
          }),
        ],
  build: mode === 'preview' ? { outDir: 'dist-preview' } : undefined,
}));
