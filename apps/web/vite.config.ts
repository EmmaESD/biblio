import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Les appels à /api sont redirigés vers le back NestJS
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
