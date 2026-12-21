import { test as preparo } from '@playwright/test'

// Uma entrada só na demonstração, que tem limite de entradas por minuto
preparo('entrar na demonstração', async ({ request }) => {
  const resposta = await request.post('/api/sessao/demonstracao')
  if (!resposta.ok()) throw new Error(`Demonstração respondeu ${resposta.status()}`)
  await request.storageState({ path: 'e2e/.demo.json' })
})
