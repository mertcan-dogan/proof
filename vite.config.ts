import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Tells the browser to block any connection to another site, so the published
 * app cannot send entries anywhere even by mistake.
 */
const noOutsideConnections: Plugin = {
  name: 'no-outside-connections',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
    },
  ],
}

export default defineConfig({
  // Relative addresses, so it works at username.github.io/any-name/.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    noOutsideConnections,
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      workbox: { globPatterns: ['**/*.{html,js,css,svg,png,webmanifest}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Proof',
        short_name: 'Proof',
        description: 'Kişisel günlük: kimlik, adım, kanıt, değerlendirme.',
        lang: 'tr',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f6f6f2',
        theme_color: '#f6f6f2',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  server: {
    port: 5199,
    strictPort: true,
    // Wait for files to be fully written, or a half-saved copy can get stuck.
    watch: { awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 50 } },
  },
  preview: { port: 5198, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    // These judge what happens, not how fast a busy computer is.
    testTimeout: 15_000,
  },
})
