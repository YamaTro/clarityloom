import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/clarityloom/',
  plugins: [react(), tailwindcss()],
  test: { css: { include: [/\/src\/index\.css\?raw$/u] } },
})
