/// <reference types="vitest/config" />
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Para onde o dev server encaminha /api e /uploads (padrão: backend local na 3000)
  const target = env.VITE_PROXY_TARGET || 'http://localhost:3000'

  return {
    plugins: [preact(), tailwindcss()],
    server: {
      proxy: {
        '/api': target,
        '/uploads': target,
      },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.ts'],
    },
  }
})
