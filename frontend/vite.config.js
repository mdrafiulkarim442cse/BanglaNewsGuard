import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Dev + preview proxy: the React app talks to /api and Vite forwards
// it to the real FastAPI backend on 127.0.0.1:8000. No mock data.
const proxyTarget = process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Bind IPv4 loopback explicitly: the default "localhost" can bind
    // IPv6-only (::1) on some machines, making http://127.0.0.1:5173 fail.
    host: '127.0.0.1',
    port: 5173,
    proxy: { '/api': proxyTarget },
  },
  preview: {
    host: '127.0.0.1',
    port: 5173,
    proxy: { '/api': proxyTarget },
  },
})
