import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'

test.skip(Boolean(process.env.SITE), 'grava no banco: só com o app local')
test.use({ storageState: { cookies: [], origins: [] } })

const banco = (sql: string) => execFileSync('docker', ['exec', '-i', 'musicmakers-db', 'psql', '-U', 'postgres', '-d', 'musicmakers_db', '-v', 'ON_ERROR_STOP=1', '-qAt'], { input: sql }).toString().trim()

test('o que se cria pela tela continua lá depois de recarregar', async ({ page, context }, info) => {
  const email = `escrita-${randomBytes(6).toString('hex')}@exemplo.invalid`
  const limpa = () => banco(`DELETE FROM banda WHERE id IN (SELECT m.banda_id FROM membro_banda m JOIN usuario u ON u.id = m.usuario_id WHERE u.email = '${email}'); DELETE FROM usuario WHERE email = '${email}';`)
  const token = randomBytes(32).toString('base64url')
  try {
    banco(`WITH u AS (INSERT INTO usuario (nome, email, senha, tipo_usuario, email_verificado, termos_aceitos_em) VALUES ('Lia Escrita', '${email}', '!', 'GESTOR', true, now()) RETURNING id),
      s AS (INSERT INTO sessao (usuario_id, token_hash, criada_em, expira_em) SELECT id, '${createHash('sha256').update(token).digest('base64')}', now(), now() + interval '1 hour' FROM u),
      b AS (INSERT INTO banda (nome, cidade, estado) VALUES ('Banda da Escrita', 'Montenegro', 'RS') RETURNING id)
      INSERT INTO membro_banda (usuario_id, banda_id, funcao, gestor, dono) SELECT u.id, b.id, 'Fundador', true, true FROM u, b;`)
    await context.addCookies([{ name: 'sessao', value: token, url: info.project.use.baseURL }])
    const janela = page.getByRole('dialog')
    const salva = () => janela.getByRole('button', { name: 'Salvar' }).dblclick()

    // De noite, o ensaio de hoje às 19h já teria saído da lista de próximos
    await page.clock.setFixedTime(new Date(`${new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })}T12:00:00-03:00`))
    await page.goto('/agenda')
    await page.getByRole('button', { name: 'Novo compromisso' }).first().click()
    await janela.getByRole('textbox', { name: 'Local (opcional)' }).fill('Garagem da Lia')
    await salva()
    await expect(janela).toBeHidden()
    await page.reload()
    await expect(page.getByText('Garagem da Lia')).toHaveCount(1)

    await page.goto('/caixa')
    await page.getByRole('button', { name: 'Novo lançamento' }).first().click()
    await janela.getByLabel(/^Valor/).fill('15000')
    await janela.getByRole('button', { name: 'Equipamento' }).click()
    // O servidor grava, mas a resposta se perde: tentar de novo não pode lançar outra vez
    await page.route('**/api/financeiro/banda/*', async (rota) => {
      if (rota.request().method() !== 'POST') return rota.fallback()
      await rota.fetch()
      await rota.abort()
    })
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela.getByText('Não foi possível conectar ao servidor')).toBeVisible()
    await page.unrouteAll()
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela).toBeHidden()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Editar: Equipamento' }).first()).toBeVisible()
    expect(banco(`SELECT count(*), sum(f.valor) FROM financeiro f JOIN banda b ON b.id = f.banda_id JOIN membro_banda m ON m.banda_id = b.id JOIN usuario u ON u.id = m.usuario_id WHERE u.email = '${email}'`)).toBe('1|150.00')

    // Outra pessoa salvou a mesma música enquanto esta editava: avisa, e não apaga a mudança dela
    await page.goto('/repertorio')
    await page.getByRole('button', { name: 'Nova música' }).first().click()
    await janela.getByLabel('Nome da música').fill('Valsa da Lia')
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela).toBeHidden()
    const edita = async (tom: string) => {
      await page.getByRole('button', { name: 'Opções: Valsa da Lia' }).click()
      await page.getByRole('menuitem', { name: 'Editar' }).click()
      await janela.getByLabel('Tom').fill(tom)
    }
    await edita('G')
    banco(`UPDATE musica SET tom = 'Am' WHERE banda_id IN (SELECT m.banda_id FROM membro_banda m JOIN usuario u ON u.id = m.usuario_id WHERE u.email = '${email}')`)
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela.getByText('Outra pessoa salvou uma mudança aqui')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Descartar' }).click()
    await expect(janela).toBeHidden()
    await edita('C')
    // Salvou, mas a resposta se perdeu: tentar de novo não culpa outra pessoa
    await page.route('**/api/musicas/*', async (rota) => {
      if (rota.request().method() !== 'PUT') return rota.fallback()
      await rota.fetch()
      await rota.abort()
    }, { times: 1 })
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela.getByText('Não foi possível conectar ao servidor')).toBeVisible()
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela).toBeHidden()
    expect(banco(`SELECT tom FROM musica WHERE banda_id IN (SELECT m.banda_id FROM membro_banda m JOIN usuario u ON u.id = m.usuario_id WHERE u.email = '${email}')`)).toBe('C')

    // A cor escolhida pinta o app e fica no histórico
    await page.goto('/banda')
    await page.getByRole('button', { name: 'Editar banda' }).click()
    await janela.getByRole('button', { name: 'Rock', exact: true }).click()
    await janela.getByRole('button', { name: 'Azul-marinho' }).click()
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela).toBeHidden()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-cor', 'MARINHO')
    await page.goto('/historico')
    await expect(page.getByText('Azul-marinho').first()).toBeVisible()

    // Ligar a página salva na hora, com o endereço tirado do nome
    await page.goto('/banda')
    await page.getByRole('switch', { name: 'Página pública: desligada' }).click()
    await expect(page.getByRole('switch', { name: 'Página pública: ligada' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ver página' })).toHaveAttribute('href', /^\/b\/.{3,}/)

    await page.goto('/vagas')
    await page.getByRole('button', { name: 'Publicar vaga' }).first().click()
    await janela.getByLabel('Título').fill('Baixista para bailes')
    await janela.getByRole('button', { name: /^Instrumento: / }).click()
    await page.getByRole('option', { name: 'Baixo', exact: true }).click()
    await janela.getByRole('button', { name: /^Pagamento: / }).click()
    await page.getByRole('option', { name: 'Cachê por show' }).click()
    await janela.getByLabel('Ensaios (opcional)').fill('Terças à noite')
    await janela.getByRole('button', { name: 'Publicar vaga' }).click()
    await expect(page.getByText('Cachê por show')).toBeVisible()
    await expect(page.getByText('Terças à noite')).toBeVisible()

    // O sininho mostra os avisos e, em cima, oferece as notificações do aparelho até a pessoa responder
    await page.addInitScript(() => Object.defineProperty(Notification, 'permission', { get: () => 'default' }))
    await page.reload()
    const oferta = page.getByRole('dialog', { name: 'Avisos' }).getByRole('button', { name: 'Agora não' })
    await page.getByRole('button', { name: /^Avisos/ }).click()
    await oferta.click()
    await expect(oferta).toBeHidden()
    await page.reload()
    await page.getByRole('button', { name: /^Avisos/ }).click()
    await expect(page.getByRole('dialog', { name: 'Avisos' })).toBeVisible()
    await expect(oferta).toBeHidden()
  } finally {
    limpa()
  }
})
