import { defineConfig, mergeConfig } from 'vite'
import comum from './vite.config.ts'

// Separado do site: quem usa o app não baixa nada da área de admin
export default mergeConfig(comum, defineConfig({
  build: { emptyOutDir: false, copyPublicDir: false, rollupOptions: { input: 'admin.html' } },
}))
