import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    vuetify({ autoImport: true }),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifestFilename: 'manifest.webmanifest',
      includeAssets: ['icons/*.png'],
      manifest: {
        id: '/',
        name: 'Juan Nutrisyon Scanner',
        short_name: 'JN Scanner',
        description: 'Read nutrition labels and understand calories, nutrients, and PNPM assessments.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f5f7f3',
        theme_color: '#598D21',
        icons: [
          { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Skip the bundled onnxruntime WASM (27 MB): the app loads it from jsdelivr.
        // .woff is enough for fonts.
        globPatterns: ['**/*.{js,css,html,png,webp,woff,woff2}'],
        // The bundle includes Vuetify, OpenCV and the geometry worker.
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        // The icon font CSS adds ?v=…, which would otherwise miss the precache when offline.
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/],
        // Control the first visit too, so its OCR downloads are cached without a reload.
        clientsClaim: true,
        // The label reader's models and runtime are cached by src/services/ocr/ocrAssets.ts.
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    // PaddleOCR resolves its packaged module worker relative to its own ESM entry.
    exclude: ['@paddleocr/paddleocr-js'],
    include: ['@techstark/opencv-js', 'clipper-lib', 'js-yaml'],
  },
  test: {
    environment: 'jsdom',
    server: { deps: { inline: ['vuetify'] } },
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.spec.ts', 'benchmark/**/*.spec.ts', 'evaluation/**/*.spec.ts'],
  },
})
