import { defineConfig } from 'vite'

// O service worker sai em um arquivo só, na raiz do site, para valer em todas as páginas
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: { entry: 'src/sw/sw.ts', formats: ['iife'], name: 'sw', fileName: () => 'sw.js' },
  },
})
