import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Frontend unit/component tests (Vitest + jsdom). Run with:
//   npx vitest run
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    css: false,
  },
})
