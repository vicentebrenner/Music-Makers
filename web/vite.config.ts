import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Uma origem só para o navegador, senão o cookie da sessão não vai
  server: { proxy: { '/api': { target: process.env.API_URL ?? 'http://localhost:8081' } } },
  build: { chunkSizeWarningLimit: 800 },
})
