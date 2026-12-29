import { defineConfig, devices } from '@playwright/test'

const canal = process.env.CI ? undefined : 'chrome'
// Sem animação: o contraste é medido com o texto já parado no lugar
const comum = { storageState: 'e2e/.demo.json', reducedMotion: 'reduce' } as const

// Roda contra o app inteiro já de pé (docker compose), com a conta de demonstração
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: process.env.SITE ?? 'http://localhost:8081', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' },
  projects: [
    { name: 'preparo', testMatch: /preparo\.ts/, use: { channel: canal } },
    { name: 'computador', dependencies: ['preparo'], use: { ...devices['Desktop Chrome'], ...comum, channel: canal } },
    { name: 'celular', dependencies: ['preparo'], use: { ...devices['Pixel 7'], ...comum, channel: canal } },
  ],
})
