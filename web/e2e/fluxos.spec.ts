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

  test('cadastro pede o tipo de conta e a mesma senha duas vezes', async ({ page }) => {
    let enviados = 0
    await page.route('**/api/conta', (rota) => {
      enviados++
      return rota.fulfill({ status: 204 })
    })
    await page.goto('/cadastro')
    await page.getByLabel('Nome').fill('Ana Teste')
    await page.getByLabel('E-mail').fill('ana@exemplo.invalid')
    await page.getByLabel('Senha', { exact: true }).fill('uma-senha-boa')
    await page.getByLabel('Repita a senha').fill('outra-senha')
    const criar = page.getByRole('button', { name: 'Criar conta' })
    await criar.click()
    await expect(page.getByText('Preencha o campo que falta')).toBeVisible()
    await page.getByText('Toco ou busco banda').click()
    await criar.click()
    await expect(page.getByText('As senhas não são iguais')).toBeVisible()
    expect(enviados).toBe(0)
    await page.getByLabel('Repita a senha').fill('uma-senha-boa')
    await criar.click()
    await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible()
    await semFalhasDeAcessibilidade(page)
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
  await expect(page.getByText('Paradise City')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  // Quem canta vê a letra e o que é de todos; o resto fica a um toque
  const musica = page.getByRole('listitem').filter({ hasText: 'Paradise City' }).first()
  await expect(musica.getByRole('button', { name: 'Letra · Vocal: letra.pdf', exact: true })).toBeVisible()
  await expect(musica.getByText('Tablatura · Guitarra')).toBeHidden()
  const [pdf] = await Promise.all([
    page.context().waitForEvent('response', (r) => r.url().includes('/demo/letra.pdf?musica=')),
    musica.getByRole('button', { name: 'Letra · Vocal: letra.pdf', exact: true }).click(),
  ])
  expect(pdf.status()).toBe(200)
  expect(pdf.headers()['content-type']).toBe('application/pdf')
  await page.bringToFront()
  await musica.getByRole('button', { name: /^Dos outros/ }).click()
  await expect(musica.getByText('Tablatura · Guitarra')).toBeVisible()
  await page.goto('/caixa')
  await expect(page.getByText('Cordas e baquetas')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  // Endereço antigo da tela, que ainda está em notificações já enviadas
  await page.goto('/membros')
  await expect(page.getByRole('heading', { level: 1, name: 'Banda' })).toBeVisible()
  await expect(page.getByText('Rafael Lima')).toBeVisible()
  await semFalhasDeAcessibilidade(page)

  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Mudar nome' }).click()
  await page.getByRole('button', { name: 'Salvar' }).last().click()
  await expect(page.getByText('Na demonstração dá só para olhar')).toBeVisible()
})

test('modo palco passa as músicas e volta com o botão do navegador', async ({ page }) => {
  await page.goto('/agenda')
  await page.getByRole('link', { name: 'Setlist e cachê' }).first().click()
  await page.getByRole('button', { name: 'Modo palco' }).click()
  const palco = page.getByRole('dialog', { name: 'Modo palco' })
  await expect(palco.getByRole('heading')).toHaveText('Welcome to the Jungle')
  await expect(palco.getByRole('button', { name: 'Música anterior' })).toBeDisabled()
  await semFalhasDeAcessibilidade(page)
  await palco.getByRole('button', { name: 'Próxima música' }).click()
  await expect(palco.getByRole('heading')).toHaveText('Sweet Child O\' Mine')
  await page.goBack()
  await expect(palco).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Setlist' })).toBeVisible()
})

test('cidade sugere pela lista e já preenche o estado', async ({ page }) => {
  await page.goto('/perfil')
  const cidade = page.getByLabel('Cidade', { exact: true })
  await cidade.fill('sao leop')
  await page.getByRole('option', { name: 'São Leopoldo RS' }).click()
  await expect(cidade).toHaveValue('São Leopoldo')
  await expect(page.getByLabel('Estado')).toHaveValue('RS')
  await cidade.fill('santa mari')
  await semFalhasDeAcessibilidade(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(cidade).toHaveValue(/^Santa Mari/)
})

test('janela abre o calendário e fecha ao clicar fora', async ({ page }) => {
  await page.goto('/caixa')
  await page.getByRole('button', { name: 'Novo lançamento' }).first().click()
  const lancar = page.getByRole('dialog', { name: 'Novo lançamento' })
  await lancar.getByRole('button', { name: /^Dia/ }).click()
  await semFalhasDeAcessibilidade(page)
  await page.getByRole('dialog', { name: 'Dia' }).getByRole('button', { name: /, 15 de/ }).click()
  await expect(lancar.getByRole('button', { name: /^Dia: 15\// })).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(lancar).toBeHidden()
})

for (const [locale, colorScheme, titulo] of [['pt-PT', 'dark', 'Configurações'], ['es-ES', 'light', 'Settings']] as const) {
  test(`tema e idioma seguem o sistema em ${locale}`, async ({ browser }) => {
    const contexto = await browser.newContext({ locale, colorScheme, storageState: 'e2e/.demo.json' })
    const page = await contexto.newPage()
    const raiz = page.locator('html')
    await page.goto('/configuracoes')
    await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible()
    await expect(raiz).toHaveAttribute('data-tema', colorScheme === 'dark' ? 'escuro' : 'claro')

    await page.emulateMedia({ colorScheme: colorScheme === 'dark' ? 'light' : 'dark' })
    await expect(raiz).toHaveAttribute('data-tema', colorScheme === 'dark' ? 'claro' : 'escuro')

    await page.getByRole('button', { name: /^(Escuro|Dark)$/ }).click()
    await page.getByRole('button', { name: 'English' }).click()
    await page.emulateMedia({ colorScheme: 'light' })
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
    await expect(raiz).toHaveAttribute('data-tema', 'escuro')

    await page.getByRole('button', { name: 'System' }).first().click()
    await expect(raiz).toHaveAttribute('data-tema', 'claro')
    await contexto.close()
  })
}

test('sem internet, agenda e repertório continuam abertos', async ({ page, context }) => {
  await page.goto('/painel')
  await expect(page.getByText('Demonstração com uma banda fictícia')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  // A primeira visita registra o service worker; esta segunda passa por ele e guarda as respostas
  for (const caminho of ['/agenda', '/repertorio']) {
    await page.goto(caminho)
    await expect(page.locator('main')).toContainText(caminho === '/agenda' ? 'Festival de Verão' : 'Paradise City')
  }
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Sem internet')).toBeVisible()
  await expect(page.getByText('Paradise City')).toBeVisible()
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
  await page.getByRole('dialog').getByRole('button', { name: 'Sair', exact: true }).click()
  await expect(page).toHaveURL(/\/entrar|\/$/)
  expect(await page.evaluate(() => caches.has('dados'))).toBe(false)
})
