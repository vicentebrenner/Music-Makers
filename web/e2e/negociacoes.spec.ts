import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.skip(Boolean(process.env.SITE), 'grava no banco: só com o app local')
test.use({ storageState: { cookies: [], origins: [] } })

const banco = (sql: string) => execFileSync('docker', ['exec', '-i', 'musicmakers-db', 'psql', '-U', 'postgres', '-d', 'musicmakers_db', '-v', 'ON_ERROR_STOP=1', '-qAt'], { input: sql }).toString().trim()

test('a negociação vai do contato ao show na agenda', async ({ page, context }, info) => {
  const email = `negocio-${randomBytes(6).toString('hex')}@exemplo.invalid`
  const daConta = `(SELECT m.banda_id FROM membro_banda m JOIN usuario u ON u.id = m.usuario_id WHERE u.email = '${email}')`
  const token = randomBytes(32).toString('base64url')
  const largo = info.project.name === 'computador'
  try {
    banco(`WITH u AS (INSERT INTO usuario (nome, email, senha, tipo_usuario, email_verificado, termos_aceitos_em) VALUES ('Lia Negocia', '${email}', '!', 'GESTOR', true, now()) RETURNING id),
      s AS (INSERT INTO sessao (usuario_id, token_hash, criada_em, expira_em) SELECT id, '${createHash('sha256').update(token).digest('base64')}', now(), now() + interval '1 hour' FROM u),
      b AS (INSERT INTO banda (nome, cidade, estado) VALUES ('Banda do Negócio', 'Montenegro', 'RS') RETURNING id)
      INSERT INTO membro_banda (usuario_id, banda_id, funcao, gestor, dono) SELECT u.id, b.id, 'Fundador', true, true FROM u, b;`)
    await context.addCookies([{ name: 'sessao', value: token, url: info.project.use.baseURL }])
    const janela = page.getByRole('dialog').last()
    const etapa = (nome: string) => page.getByRole('region', { name: nome })

    await page.goto('/negociacoes')
    await page.getByRole('button', { name: 'Nova negociação' }).first().click()
    await janela.getByLabel('Local ou evento').fill('Bar do Porto')
    await janela.getByLabel('Contratante (opcional)', { exact: true }).fill('Jonas Reis')
    await janela.getByLabel('Valor').fill('150000')
    await janela.getByLabel('WhatsApp do contratante').fill('00000000000')
    await janela.getByRole('button', { name: /^Data do show/ }).click()
    await janela.getByRole('button', { name: 'Próximo mês' }).click()
    await janela.getByRole('button', { name: /, 15 de / }).click()
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(etapa('Novo contato').getByText('Bar do Porto', { exact: true })).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    // No computador arrasta; no celular, pelo menu
    if (largo) await etapa('Novo contato').getByRole('listitem').dragTo(etapa('Data reservada'))
    else {
      await page.getByRole('button', { name: /^Mover para ?: Bar do Porto/ }).click()
      await page.getByRole('menuitem', { name: 'Data reservada' }).click()
    }
    await expect(etapa('Data reservada').getByText('Bar do Porto', { exact: true })).toBeVisible()

    // A reserva aparece na agenda e volta para o cartão
    await page.goto('/agenda')
    await page.getByRole('link', { name: /^Bar do Porto .*, 15 de / }).click()
    await expect(page.getByRole('dialog', { name: 'Bar do Porto' }).getByText('Jonas Reis')).toBeVisible()
    await page.getByRole('dialog', { name: 'Bar do Porto' }).getByRole('button', { name: 'Fechar' }).click()

    if (!largo) await page.getByRole('button', { name: /^Data reservada/ }).click()
    await page.getByRole('button', { name: /^Mover para ?: Bar do Porto/ }).click()
    await page.getByRole('menuitem', { name: 'Fechado' }).click()
    await janela.getByLabel('Avisar a banda por e-mail').uncheck()
    await janela.getByLabel('Sinal').fill('50000')
    await janela.getByLabel('Local').fill('Rua do Porto, 10')
    await janela.getByRole('button', { name: 'Criar o show na agenda' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect.poll(() => banco(`SELECT string_agg(valor::int::text, ',' ORDER BY id) FROM financeiro WHERE status = 'PENDENTE' AND banda_id IN ${daConta}`)).toBe('500,1000')
    await page.getByRole('button', { name: 'Bar do Porto', exact: true }).click()
    await page.getByRole('link', { name: 'Ver o show na agenda' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Bar do Porto' })).toBeVisible()
    await expect(page.getByText('Rua do Porto, 10')).toBeVisible()
    // No dia, quem contratou está à mão
    await expect(page.getByText('Jonas Reis')).toBeVisible()
    await expect(page.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5500000000000')
    // Dividir mais do que o cachê avisa e pede confirmação no botão
    await page.getByRole('button', { name: 'Dividir cachê' }).click()
    await expect(janela.getByLabel('Quanto dividir')).toHaveValue('1.500,00')
    await janela.getByLabel(/^Valor: /).fill('900000')
    await expect(janela.getByText(/Passa do total em R\$\s7\.500,00/)).toBeVisible()
    await expect(janela.getByRole('button', { name: 'Salvar mesmo assim' })).toBeVisible()
    await janela.getByLabel('Quanto dividir').fill('200000')
    await expect(janela.getByText(/Passa do cachê em R\$\s500,00/)).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await janela.getByLabel('Quanto dividir').fill('150000')
    await expect(janela.getByRole('button', { name: 'Salvar', exact: true })).toBeVisible()

    // Na lista da agenda, o contratante e o cachê vêm da negociação
    await page.goto('/agenda')
    await page.getByRole('button', { name: 'Lista', exact: true }).click()
    await expect(page.getByRole('listitem').filter({ hasText: 'Bar do Porto' }).getByText(/Jonas Reis · R\$\s1\.500,00/)).toBeVisible()

    // Não fechou pede o motivo e sai das colunas
    await page.goto('/negociacoes')
    if (!largo) await page.getByRole('button', { name: /^Fechado/ }).click()
    await page.getByRole('button', { name: /^Mover para ?: Bar do Porto/ }).click()
    await page.getByRole('menuitem', { name: 'Não fechou' }).click()
    await janela.getByRole('button', { name: /^Por que não fechou/ }).click()
    await page.getByRole('option', { name: 'Preço' }).click()
    // O show já está na agenda: sai junto, com o que estava a receber
    await expect(janela.getByText(/R\$\s1\.500,00 a receber/)).toBeVisible()
    await expect(janela.getByLabel('Excluir também o show da agenda')).toBeChecked()
    await janela.getByLabel('Avisar também por e-mail').uncheck()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(page.getByText('Não fecharam (1)')).toBeVisible()
    const sobrou = `SELECT (SELECT count(*) FROM evento WHERE banda_id IN ${daConta}) || ' ' || (SELECT count(*) FROM financeiro WHERE banda_id IN ${daConta})`
    await expect.poll(() => banco(sobrou)).toBe('0 0')

    // Voltou atrás e fechou de novo. Agora o show cai pela agenda
    await page.getByText('Não fecharam (1)').click()
    await page.getByRole('button', { name: /^Mover para ?: Bar do Porto/ }).click()
    await page.getByRole('menuitem', { name: 'Fechado' }).click()
    await janela.getByLabel('Avisar a banda por e-mail').uncheck()
    await janela.getByRole('button', { name: 'Criar o show na agenda' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await page.getByRole('button', { name: 'Bar do Porto', exact: true }).click()
    await page.getByRole('link', { name: 'Ver o show na agenda' }).click()
    if (largo) await page.getByRole('button', { name: 'Excluir: Bar do Porto' }).click()
    else {
      await page.getByRole('button', { name: 'Opções: Bar do Porto' }).click()
      await page.getByRole('menuitem', { name: 'Excluir' }).click()
    }
    await expect(janela.getByText(/R\$\s1\.500,00 a receber/)).toBeVisible()
    await expect(janela.getByText('A negociação passa para "Não fechou"')).toBeVisible()
    await janela.getByLabel('Avisar também por e-mail').uncheck()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await janela.getByRole('button', { name: 'Excluir' }).click()
    await expect.poll(() => banco(sobrou)).toBe('0 0')
    await page.goto('/negociacoes')
    await expect(page.getByText('Não fecharam (1)')).toBeVisible()
  } finally {
    banco(`DELETE FROM banda WHERE id IN ${daConta}; DELETE FROM usuario WHERE email = '${email}';`)
  }
})
