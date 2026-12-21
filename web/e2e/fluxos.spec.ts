import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const semFalhasDeAcessibilidade = async (page: Page) => {
  // A gaita 3D é decorativa e fica fora da conta
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('canvas').analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
}

test.describe('sem conta', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('páginas abertas carregam e são acessíveis', async ({ page }) => {
  for (const caminho of ['/', '/sobre', '/privacidade', '/entrar', '/cadastro']) {
    await page.goto(caminho)
    await expect(page.locator('h1').first()).toBeVisible()
    await semFalhasDeAcessibilidade(page)
  }
  await page.goto('/pagina-que-nao-existe')
  await expect(page.getByText('saiu do tom')).toBeVisible()
  })
})

test('demonstração mostra a banda e não deixa mudar nada', async ({ page }) => {
  await page.goto('/painel')
  await expect(page.getByText('Demonstração com uma banda fictícia')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await page.goto('/agenda')
  await expect(page.getByText('Festival de Verão').first()).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await page.goto('/repertorio')
  await expect(page.getByText('Tempo Perdido')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await page.goto('/caixa')
  await expect(page.getByText('Cordas e baquetas')).toBeVisible()

  await page.goto('/configuracoes')
  await page.getByRole('button', { name: 'Salvar' }).last().click()
  await expect(page.getByText('Na demonstração dá só para olhar')).toBeVisible()
})

test('sem internet, agenda e repertório continuam abertos', async ({ page, context }) => {
  await page.goto('/painel')
  await expect(page.getByText('Demonstração com uma banda fictícia')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  // A primeira visita registra o service worker; esta segunda passa por ele e guarda as respostas
  for (const caminho of ['/agenda', '/repertorio']) {
    await page.goto(caminho)
    await expect(page.locator('main')).toContainText(caminho === '/agenda' ? 'Festival de Verão' : 'Tempo Perdido')
  }
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Sem internet')).toBeVisible()
  await expect(page.getByText('Tempo Perdido')).toBeVisible()
  await page.getByRole('link', { name: 'Agenda' }).first().click()
  await expect(page.getByText('Festival de Verão').first()).toBeVisible()
  await context.setOffline(false)
})

test('sair apaga o que estava guardado no aparelho', async ({ browser }) => {
  // Contexto próprio, para o sair não derrubar a sessão dos outros testes
  const page = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage()
  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Ver uma demonstração' }).click()
  await expect(page.getByText('Demonstração com uma banda fictícia')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.goto('/agenda')
  await expect(page.getByText('Festival de Verão').first()).toBeVisible()
  await page.goto('/configuracoes')
  await page.getByRole('main').getByRole('button', { name: 'Sair', exact: true }).click()
  await expect(page).toHaveURL(/\/entrar|\/$/)
  expect(await page.evaluate(() => caches.has('dados'))).toBe(false)
})
