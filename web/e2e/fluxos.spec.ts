import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import { quantosVao } from '../src/agenda/datas'
import { texto } from '../src/avisos/texto'
import { categoriaNoIdioma } from '../src/caixa/cores'
import { funcaoNoIdioma } from '../src/perfil/listas'
import { pt } from '../src/preferencias/pt'
import { extenso } from '../src/show/extenso'

const semFalhasDeAcessibilidade = async (page: Page) => {
  // A gaita 3D é decorativa e fica fora da conta
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('canvas').analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
}

const escolhe = async (page: Page, campo: string, opcao: string) => {
  await page.getByRole('button', { name: new RegExp(`^${campo}: `) }).first().click()
  await page.getByRole('option', { name: opcao, exact: true }).click()
}

// O show da demonstração é daqui a 6 dias, então está sempre nos próximos
const mostraFestival = (page: Page) => expect(page.getByRole('heading', { name: 'Festival de Verão' })).toBeVisible()

test('textos do app saem no singular, sem repetir e no idioma escolhido', () => {
  const evento = { confirmados: 1, pessoas: null } as unknown as Parameters<typeof quantosVao>[0]
  expect([quantosVao(evento, pt), quantosVao({ ...evento, confirmados: 2 }, pt)]).toEqual(['1 confirmado', '2 confirmados'])
  const aviso = { tipo: 'EVENTO_NOVO', banda: 'Banda Aurora', pessoa: 'Lia', assunto: 'SHOW' } as Parameters<typeof texto>[0]
  expect(texto(aviso, pt)).toBe('Lia marcou Show na agenda da Banda Aurora')
  expect(texto({ ...aviso, banda: 'Bandana' }, pt)).toBe('Lia marcou Show na agenda da banda Bandana')
  expect([categoriaNoIdioma('Transporte', 'en'), categoriaNoIdioma('Transport', 'pt-BR'), categoriaNoIdioma('Van', 'en')]).toEqual(['Transport', 'Transporte', 'Van'])
  expect(funcaoNoIdioma('Voz, Guitarra', 'en')).toBe('Vocals, Electric guitar')
})

test('duas animações não usam o mesmo nome: a última carregada valeria para as duas', async () => {
  const estilos = await Promise.all(['index.css', 'inicio/inicio.css'].map((nome) => readFile(`src/${nome}`, 'utf8')))
  const nomes = [...estilos.join().matchAll(/@keyframes ([\w-]+)/g)].map(([, nome]) => nome)
  expect(nomes.filter((nome, i) => nomes.indexOf(nome) !== i)).toEqual([])
})

test.describe('sem conta', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('páginas abertas carregam e são acessíveis', async ({ page }) => {
  for (const caminho of ['/', '/sobre', '/privacidade', '/termos', '/entrar', '/cadastro']) {
    await page.goto(caminho)
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', new RegExp(`${caminho}$`))
    await semFalhasDeAcessibilidade(page)
  }
  await page.goto('/pagina-que-nao-existe')
  await expect(page.getByText('Página não encontrada')).toBeVisible()
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  })

  test('área de admin só existe no endereço secreto', async ({ page }) => {
    const caminho = process.env.ADMIN_CAMINHO ?? 'endereco-de-admin-somente-neste-computador'
    await page.goto('/admin')
    await expect(page.getByText('Página não encontrada')).toBeVisible({ timeout: 15_000 })

    await page.goto(`/${caminho}`)
    await expect(page.getByRole('heading', { name: 'Administração' })).toBeVisible()
    await semFalhasDeAcessibilidade(page)

    // O login do Google não roda em teste: daqui em diante a API é simulada
    const registros = [
      { id: 3, email: 'dona@exemplo.invalid', acao: 'SUSPENDEU', alvo: null, criadoEm: '2026-12-27T21:06:00Z' },
      { id: 2, email: 'dona@exemplo.invalid', acao: 'ENTROU', alvo: null, criadoEm: '2026-12-27T21:05:00Z' },
      { id: 1, email: null, acao: 'RECUSADO', alvo: null, criadoEm: '2026-12-27T20:58:00Z' },
    ]
    const dias = Array.from({ length: 30 }, (_, i) => ({ dia: `2026-12-${String(i + 1).padStart(2, '0')}`, ativos: i, novas: i % 3 }))
    const resumo = { contas: 12, semConfirmar: 2, bandas: 4, ativosHoje: 29, ativos7: 6, ativos30: 9, novas7: 1, novas30: 5, antigas: 10, voltaram: 7, demonstracao30: 40, ativos30Antes: 5, novas30Antes: 6, demonstracao30Antes: 40, bandas30: 1, dias }
    const conta = {
      id: 1, nome: 'Dona Teste', email: 'dona@exemplo.invalid', tipo: 'GESTOR', confirmada: false, suspensa: false, admin: false, cadastro: '2026-12-01T10:00:00',
      ultimoAcesso: '2026-12-27', celular: true, computador: true, instalado: true, bandas: ['Banda Teste'],
    }
    const banda = { id: 1, nome: 'Banda Teste', cidade: 'Montenegro', estado: 'RS', criadaEm: null, ultimaMudanca: '2026-12-27T20:58:00Z', integrantes: 1, eventos: 2, musicas: 3, lancamentos: 0, vagas: 1 }
    const uso = { bandas: 4, partes: [{ tela: 'AGENDA', bandas: 2, mudancas30: 1 }], ativos30: 9, celular: 6, computador: 3, instalado: 0 }
    await page.route('**/api/resumo', (rota) => rota.fulfill({ json: resumo }))
    await page.route('**/api/usuarios?*', (rota) => rota.fulfill({ json: { itens: rota.request().url().includes('busca=zz') ? [] : [conta], temMais: false } }))
    await page.route('**/api/bandas?*', (rota) => rota.fulfill({ json: { itens: [banda], temMais: false } }))
    const denuncias = [{ id: 7, tipo: 'BANDA', alvoId: 5, nome: 'Banda Denunciada', caminho: '/b/x', motivo: 'GOLPE', detalhe: 'Pede dinheiro', quem: null, mensagem: null, autorId: null, criadaEm: '2026-12-27T21:00:00Z' }, { id: 6, tipo: 'CANDIDATURA', alvoId: 8, nome: 'Autor Teste', caminho: null, motivo: 'OFENSA', detalhe: null, quem: 'autora@exemplo.invalid', mensagem: 'Texto ofensivo', autorId: 12, criadaEm: '2026-12-27T20:00:00Z' }]
    const saude = { emailsHoje: 85, emailsMes: 300, falhasMes: 2, bancoTamanho: 60e6, arquivosTamanho: 9e6, arquivos: 4, ligadoDesde: '2026-12-27T14:00:00Z' }
    await page.route('**/api/denuncias', (rota) => rota.fulfill({ json: denuncias }))
    const feedbacks = { media: 4.5, total: 2, itens: [{ id: 2, nota: 5, texto: 'Agenda muito boa', nome: 'Lia Teste', email: 'lia@exemplo.invalid', bandas: 'Banda Teste', criadoEm: '2026-12-27T21:00:00Z' }, { id: 1, nota: 4, texto: null, nome: 'Davi Teste', email: 'davi@exemplo.invalid', bandas: null, criadoEm: '2026-12-26T21:00:00Z' }] }
    await page.route('**/api/feedbacks', (rota) => rota.fulfill({ json: feedbacks }))
    await page.route('**/api/saude', (rota) => rota.fulfill({ json: saude }))
    const publicos = ['BANDA', 'VAGA'].map((tipo, i) => ({ tipo, id: 1, nome: `${tipo} Teste`, detalhe: null, caminho: '/b/teste', bloqueada: i === 1 }))
    const pedidos: string[] = []
    await page.route('**/api/publicos?*', (rota) => rota.fulfill({ json: { itens: publicos, temMais: false } }))
    await page.route('**/api/avisos', (rota) => {
      if (rota.request().method() === 'POST') pedidos.push(rota.request().postData()!)
      return rota.fulfill({ json: { pessoas: 12 } })
    })
    await page.route(/\/api\/(usuarios|publicos|denuncias)\/.+/, (rota) => {
      if (rota.request().method() === 'GET') return rota.fulfill({ json: 1 })
      pedidos.push(`${rota.request().method()} ${rota.request().url().split('/api')[1]}`)
      return rota.fulfill({ json: [conta] })
    })
    await page.route('**/api/uso', (rota) => rota.fulfill({ json: uso }))
    await page.route('**/api/registros', (rota) => rota.fulfill({ json: registros }))
    await page.route('**/api/sessao', (rota) =>
      rota.request().method() === 'DELETE' ? rota.fulfill({ status: 200 }) : rota.fulfill({ json: { email: 'dona@exemplo.invalid' } }))
    await page.reload()
    const celular = page.viewportSize()!.width < 768
    const vai = async (grupo: string, tela?: string) => {
      if (celular && ['Feedbacks', 'Sistema', 'Avisar'].includes(grupo)) await page.getByRole('button', { name: 'Mais' }).click()
      await page.getByRole('link', { name: new RegExp(`^${grupo}`) }).locator('visible=true').click()
      if (tela) await page.getByRole('main').getByRole('link', { name: tela, exact: true }).click()
    }
    await expect(page.getByRole('heading', { name: 'Início', level: 1 })).toBeVisible()
    for (const texto of ['1 denúncia aberta', 'E-mails hoje: 85% do limite', '2 e-mails falharam neste mês', '+4 que no mês anterior', '−1 que no mês anterior']) await expect(page.getByText(texto)).toBeVisible()
    await semFalhasDeAcessibilidade(page)
    const telas = [
      ['Números', 'Visão geral', '7 abriram o app'], ['Pessoas', 'Usuários', 'E-mail sem confirmar'], ['Pessoas', 'Bandas', '1 integrante · 2 eventos'], ['Moderação', 'Denúncias', 'por alguém sem conta'],
      ['Moderação', 'Público', 'Fora do ar'], ['Avisar', '', 'hoje 12 pessoas'], ['Feedbacks', '', 'Agenda muito boa'], ['Números', 'Uso', '2 (50%)'], ['Sistema', 'Saúde', 'Perto do limite'], ['Sistema', 'Registro', 'Uma conta sem acesso tentou entrar'],
    ]
    for (const [grupo, tela, texto] of telas) {
      await vai(grupo, tela)
      await expect(page.getByRole('heading', { name: tela || (grupo === 'Avisar' ? 'Aviso para todos' : grupo), level: 1 })).toBeVisible()
      await expect(page.getByText(texto)).toBeVisible()
      await semFalhasDeAcessibilidade(page)
    }
    await vai('Pessoas', 'Usuários')
    const [planilha] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar planilha' }).click()])
    expect(planilha.suggestedFilename()).toBe('usuarios-music-makers.csv')
    await page.getByRole('searchbox').fill('zz')
    await expect(page.getByText('Nada encontrado.')).toBeVisible()
    await page.getByRole('searchbox').fill('')
    for (const [campo, opcao, parametro] of [['Mostrar', 'Novas, 7 dias', 'mostrar=NOVAS7'], ['Ordem', 'Mais novas', 'ordem=CADASTRO']]) {
      await page.getByRole('button', { name: `${campo}: ` }).click()
      await Promise.all([page.waitForRequest((pedido) => pedido.url().includes(parametro)), page.getByRole('option', { name: opcao }).click()])
    }
    await semFalhasDeAcessibilidade(page)

    const confirma = async (botao: string, noMenu = false) => {
      if (noMenu) {
        await page.getByRole('main').getByRole('button', { name: /^Opções: / }).first().click()
        await page.getByRole('menuitem', { name: botao }).click()
      } else await page.getByRole('main').getByRole('button', { name: botao, exact: true }).first().click()
      const janela = page.getByRole('dialog')
      await semFalhasDeAcessibilidade(page)
      await janela.getByRole('button').last().click()
      await expect(janela).toBeHidden()
    }
    for (const botao of ['Suspender', 'Encerrar sessões', 'Reenviar confirmação']) await confirma(botao, celular)
    await vai('Moderação')
    await expect(page.getByText('Texto ofensivo')).toBeVisible()
    for (const botao of ['Tirar do ar', 'Arquivar', 'Suspender conta']) await confirma(botao)
    await vai('Moderação', 'Público')
    for (const botao of ['Tirar do ar', 'Liberar']) await confirma(botao)
    await vai('Avisar')
    await page.getByLabel('Em português').fill('Novidade no app')
    await expect(page.getByRole('button', { name: 'Revisar e enviar' })).toBeDisabled()
    await page.getByLabel('Em inglês').fill('News in the app')
    await confirma('Revisar e enviar')
    await expect(page.getByText('Aviso enviado.')).toBeVisible()
    expect(pedidos).toEqual([
      'POST /usuarios/planilha', 'PUT /usuarios/1/suspensao', 'DELETE /usuarios/1/sessoes', 'POST /usuarios/1/confirmacao',
      'PUT /publicos/BANDA/5/bloqueio', 'DELETE /denuncias/7', 'PUT /usuarios/12/suspensao',
      'PUT /publicos/BANDA/1/bloqueio', 'DELETE /publicos/VAGA/1/bloqueio', '{"texto":"Novidade no app","textoIngles":"News in the app"}',
    ])
    if (celular) await page.getByRole('button', { name: 'Mais' }).click()
    await expect(page.getByRole('link', { name: 'Abrir o app' })).toHaveAttribute('href', '/painel')
    await page.getByRole('button', { name: 'Sair' }).click()
    await expect(page.getByRole('heading', { name: 'Administração' })).toBeVisible()
  })

  test('quem não tem conta consegue denunciar uma página', async ({ page }) => {
    const musico = { nome: 'Músico Teste', publico: true, username: 'teste', instrumentos: ['Baixo'], videos: [], bandas: [], temContato: true, foto: null, cidade: null, estado: null, nivel: null, estilos: null, biografia: null, email: null, whatsapp: null }
    let corpo = ''
    await page.route('**/api/publico/musicos/teste', (rota) => rota.fulfill({ json: musico }))
    await page.route('**/api/denuncias', (rota) => {
      corpo = rota.request().postData()!
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/m/teste')
    await page.getByRole('button', { name: 'Denunciar' }).click()
    const janela = page.getByRole('dialog')
    await janela.getByRole('button', { name: 'Enviar denúncia' }).click()
    expect(corpo).toBe('')
    await escolhe(page, 'Motivo', 'Golpe ou propaganda')
    await semFalhasDeAcessibilidade(page)
    await janela.getByRole('button', { name: 'Enviar denúncia' }).click()
    await expect(janela.getByText('Recebemos a sua denúncia')).toBeVisible()
    expect(JSON.parse(corpo)).toEqual({ tipo: 'MUSICO', alvo: 'teste', motivo: 'GOLPE', detalhe: '' })
  })

  test('contato e bloqueio de uma página levam para entrar', async ({ page }) => {
    const musico = { nome: 'Músico Teste', publico: true, username: 'teste', instrumentos: ['Baixo'], videos: [], bandas: [{ nome: 'Banda Teste', endereco: 'banda-teste', foto: null, funcao: 'Baixista' }], temContato: true, foto: null, cidade: 'Montenegro', estado: 'RS', nivel: 'Avançado', estilos: 'Rock', biografia: 'Toco há dez anos.', email: null, whatsapp: null }
    await page.route('**/api/publico/musicos/teste', (rota) => rota.fulfill({ json: musico }))
    for (const nome of ['Entrar em contato', 'Bloquear']) {
      await page.goto('/m/teste')
      await expect(page.getByRole('heading', { name: 'Membro da banda' })).toBeVisible()
      await semFalhasDeAcessibilidade(page)
      await page.getByRole('link', { name: nome }).click()
      await expect(page).toHaveURL(/entrar$/)
      expect(await page.evaluate(() => localStorage.getItem('volta'))).toBe('/m/teste')
    }
  })

  // Uma conta de verdade não dá para usar aqui: a API dela é simulada
  const conta = { id: 1, nome: 'Dona Teste', username: 'dona', email: 'dona@exemplo.invalid', tipoUsuario: 'GESTOR', membroId: null, bandaId: null, gestor: false, convitesPendentes: 0, idioma: 'pt-BR', pronto: true, demonstracao: false, foto: null }

  test.describe('com o servidor dormindo', () => {
    // O service worker faria o pedido por fora da simulação
    test.use({ serviceWorkers: 'block' })

    test('quem não tem conta já vê o formulário', async ({ page }) => {
      await page.route('**/api/sessao', () => {})
      for (const [caminho, botao] of [['/cadastro', /^Músico/], ['/entrar', 'Entrar']] as const) {
        await page.goto(caminho)
        await expect(page.getByRole('main').getByRole('button', { name: botao, exact: true })).toBeVisible()
      }
      await page.addInitScript(() => localStorage.setItem('conta', '1'))
      await page.reload()
      await expect(page.getByText('Afinando os instrumentos')).toBeVisible()
    })
  })

  test('cadastro só segue com os termos aceitos', async ({ page }) => {
    let corpo = ''
    await page.route('**/api/conta', (rota) => {
      corpo = rota.request().postData()!
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/cadastro')
    await page.getByText('Gestor de banda').click()
    await page.getByLabel('E-mail').fill('dona@exemplo.invalid')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Nome').fill('Dona Teste')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Senha', { exact: true }).fill('senha-de-teste')
    await page.getByLabel('Confirmar senha').fill('senha-de-teste')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible()
    expect(corpo).toBe('')
    await page.getByRole('checkbox', { name: /Aceito os/ }).check()
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByRole('heading', { name: 'Verifique seu e-mail' })).toBeVisible()
    expect(JSON.parse(corpo).aceitaTermos).toBe(true)
  })

  test('o botão do Google só aparece depois que o definitivo toma o lugar do provisório', async ({ page }) => {
    await page.route('https://accounts.google.com/gsi/client', (rota) => rota.fulfill({
      contentType: 'text/javascript',
      body: `window.google = { accounts: { id: { initialize() {}, renderButton: (lugar) => {
        lugar.innerHTML = '<div><div id="provisorio" style="height:40px"></div><iframe title="Google" style="display:block;border:0;height:44px"></iframe></div>' } } } }`,
    }))
    await page.goto('/entrar')
    const lugar = page.locator('div:has(> div > #provisorio)')
    await expect(lugar).toHaveCSS('opacity', '0')
    await page.locator('#provisorio').evaluate((e) => e.setAttribute('style', 'height:0'))
    await expect(page.locator('div:has(> div > iframe[title="Google"])')).toHaveCSS('opacity', '1', { timeout: 2000 })
  })

  test.describe('com a API simulada', () => {
    // O service worker faz os próprios pedidos, que escapam da simulação
    test.use({ serviceWorkers: 'block' })

    test('quem já tinha conta aceita os termos uma vez', async ({ page }) => {
      let aceitou = false
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: aceitou, senhaPropria: true } }))
      await page.route('**/api/conta/termos', (rota) => {
        aceitou = true
        return rota.fulfill({ status: 200 })
      })
      await page.goto('/configuracoes')
      await expect(page.getByRole('heading', { name: 'Antes de continuar' })).toBeVisible()
      await semFalhasDeAcessibilidade(page)
      await page.getByRole('checkbox').check()
      await page.getByRole('button', { name: 'Continuar' }).click()
      await expect(page.getByRole('heading', { name: 'Configurações' })).toBeVisible()
    })

    test('conta do Google cria senha e se exclui sem ter uma', async ({ page }) => {
      const corpos: string[] = []
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: true, senhaPropria: false } }))
      await page.route(/\/api\/(conta\/senha|usuarios\/1)$/, (rota) => {
        corpos.push(rota.request().postData()!)
        return rota.fulfill({ status: 200 })
      })
      const minha = (id: number, nome: string, dono: boolean) => ({ banda: { id, nome, genero: null, foto: null }, gestor: dono, dono, funcao: null, modulos: [] })
      await page.route('**/api/bandas', (rota) => rota.fulfill({ json: [minha(71, 'Banda Só Minha', true), minha(72, 'Banda Cheia', true), minha(73, 'Banda de Outro', false)] }))
      await page.route('**/api/bandas/*/membros', (rota) => rota.fulfill({ json: rota.request().url().includes('/71/') ? [{ id: 1 }] : [{ id: 1 }, { id: 2 }] }))
      // No lugar do botão do Google, um que responde na hora
      await page.route('https://accounts.google.com/gsi/client', (rota) => rota.fulfill({
        contentType: 'text/javascript',
        body: `let volta; window.google = { accounts: { id: { initialize: (o) => { volta = o.callback }, renderButton: (lugar) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Google de teste'; b.onclick = () => volta({ credential: 'prova' }); lugar.append(b) } } } }`,
      }))
      await page.goto('/configuracoes')
      await page.getByRole('button', { name: /^Criar senha/ }).click()
      const janela = page.getByRole('dialog')
      await expect(janela.getByLabel('Senha atual')).toHaveCount(0)
      await janela.getByRole('button', { name: 'Google de teste' }).click()
      await janela.getByLabel('Nova senha', { exact: true }).fill('senha-de-teste')
      await janela.getByLabel('Confirmar nova senha').fill('senha-de-teste')
      await semFalhasDeAcessibilidade(page)
      await janela.getByRole('button', { name: 'Criar senha' }).click()
      await expect(janela).toBeHidden()
      await page.getByRole('button', { name: 'Excluir minha conta' }).click()
      await expect(janela.getByRole('listitem')).toHaveText(['Banda Só Minha'])
      await semFalhasDeAcessibilidade(page)
      await janela.getByRole('button', { name: 'Google de teste' }).click()
      await janela.getByRole('button', { name: 'Excluir definitivamente' }).click()
      await expect.poll(() => corpos.length).toBe(2)
      expect(corpos.map((c) => JSON.parse(c))).toEqual([{ credential: 'prova', novaSenha: 'senha-de-teste' }, { credential: 'prova', bandas: [71] }])
    })

    test('primeiro acesso do músico pelo Google pergunta o tipo e deixa os estilos sem responder', async ({ page }) => {
      let tipoUsuario = 'GESTOR'
      let perfil = {}
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, tipoUsuario, pronto: false, aceitouTermos: true, senhaPropria: false } }))
      await page.route('**/api/usuarios/1/tipo', (rota) => {
        tipoUsuario = rota.request().postDataJSON().tipoUsuario
        return rota.fulfill({ status: 200 })
      })
      await page.route('**/api/musicos/usuario/1/completo', (rota) => {
        perfil = rota.request().postDataJSON()
        return rota.fulfill({ json: {} })
      })
      await page.goto('/comeco')
      await page.getByRole('button', { name: /^Músico/ }).click()
      const continuar = page.getByRole('button', { name: 'Continuar', exact: true })
      await expect(page.getByRole('heading', { name: 'O que você toca?' })).toBeVisible()
      await continuar.click()
      await expect(page.getByText('Preencha o campo que falta')).toBeVisible()
      await page.getByRole('button', { name: 'Acordeon', exact: true }).click()
      await continuar.click()
      await expect(page.getByRole('heading', { name: 'Quais são os seus estilos?' })).toBeVisible()
      await semFalhasDeAcessibilidade(page)
      await continuar.click()
      await escolhe(page, 'Estado', 'Rio Grande do Sul RS')
      await page.getByLabel('Cidade', { exact: true }).fill('montenegro')
      await page.getByRole('option', { name: 'Montenegro RS' }).click()
      await escolhe(page, 'Nível', 'Iniciante')
      await continuar.click()
      await page.getByRole('button', { name: 'Concluir' }).click()
      await expect.poll(() => perfil).toEqual({ instrumentosPrincipais: 'Acordeon', generosMusicais: '', estado: 'RS', cidade: 'Montenegro', nivelHabilidade: 'Iniciante' })
    })

    test('primeiro acesso cadastra a banda com mais de um estilo', async ({ page }) => {
      let banda = {}
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, foto: 'teste', pronto: false, aceitouTermos: true, senhaPropria: true } }))
      await page.route('**/api/bandas', (rota) => {
        if (rota.request().method() === 'POST') banda = rota.request().postDataJSON()
        return rota.fulfill({ json: { id: 1 } })
      })
      await page.goto('/comeco')
      await expect(page.getByRole('heading', { name: 'Qual é o nome da banda?' })).toBeVisible()
      // Já respondeu no cadastro se é gestor ou músico
      await expect(page.getByRole('button', { name: /^Músico/ })).toHaveCount(0)
      const continuar = page.getByRole('button', { name: 'Continuar', exact: true })
      await page.getByLabel('Nome da banda').fill('Banda Teste')
      await continuar.click()
      for (const estilo of ['Rock', 'MPB', 'Outro']) await page.getByRole('button', { name: estilo, exact: true }).click()
      await page.getByLabel('Qual estilo?').fill('Baile')
      await continuar.click()
      await escolhe(page, 'Estado', 'Rio Grande do Sul RS')
      await page.getByLabel('Cidade', { exact: true }).fill('montenegro')
      await page.getByRole('option', { name: 'Montenegro RS' }).click()
      await semFalhasDeAcessibilidade(page)
      await continuar.click()
      expect((await page.locator('img[src*="fotos/teste"]').boundingBox())!.width).toBeGreaterThan(80)
      await semFalhasDeAcessibilidade(page)
      await page.getByRole('button', { name: 'Criar banda' }).click()
      await expect.poll(() => banda).toEqual({ nome: 'Banda Teste', generoMusical: 'Rock, MPB, Baile', estado: 'RS', cidade: 'Montenegro' })
    })

    const banda = { id: 7, nome: 'Banda Teste', generoMusical: 'Rock, MPB', descricao: null, cidade: 'Montenegro', estado: 'RS', contato: null, foto: null }

    test('repertório toca o áudio, mostra a capa e ordena', async ({ page }) => {
      const base = { status: 'NOVA', tom: null, bpm: null, link: null, arquivos: [] }
      const musicas = [
        { ...base, id: 1, nome: 'Aquarela', origem: 'Zeca', duracao: 300, letra: 'La la la', capa: '0123456789abcdef0123456789abcdef' },
        { ...base, id: 2, nome: 'Bolero', origem: 'Ana', duracao: 100, capa: null, status: 'PRONTA', arquivos: [{ id: 9, tipo: 'AUDIO', nome: 'bolero.mp3', tamanho: 10, instrumento: null, meu: true }] },
      ]
      // Um segundo de silêncio
      const som = Buffer.alloc(44 + 8000)
      som.write('RIFF', 0); som.writeUInt32LE(36 + 8000, 4); som.write('WAVEfmt ', 8); som.writeUInt32LE(16, 16); som.writeUInt16LE(1, 20); som.writeUInt16LE(1, 22)
      som.writeUInt32LE(8000, 24); som.writeUInt32LE(8000, 28); som.writeUInt16LE(1, 32); som.writeUInt16LE(8, 34); som.write('data', 36); som.writeUInt32LE(8000, 40); som.fill(128, 44)
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: true, senhaPropria: true } }))
      await page.route('**/api/bandas', (rota) => rota.fulfill({ json: [{ banda, gestor: true, funcao: null, modulos: ['agenda', 'financeiro', 'membros', 'repertorio'] }] }))
      await page.route('**/api/musicas/banda/7', (rota) => rota.fulfill({ json: musicas }))
      await page.route('https://cdn-images.dzcdn.net/**', (rota) => rota.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }))
      await page.route('**/api/arquivos/9/conteudo', (rota) => rota.fulfill({ contentType: 'audio/wav', body: som }))
      await page.goto('/repertorio')
      const nomes = page.locator('main li h2')
      await expect(nomes).toHaveText(['Aquarela', 'Bolero'])
      await expect(page.locator('main li img')).toHaveAttribute('src', /cover\/0123456789abcdef/)
      await escolhe(page, 'Ordenar por', 'Duração')
      await expect(nomes).toHaveText(['Bolero', 'Aquarela'])
      await escolhe(page, 'Situação', 'Sem letra ou cifra')
      await expect(nomes).toHaveText(['Bolero'])
      await escolhe(page, 'Situação', 'Todas')
      await page.getByRole('button', { name: 'Tocar: Bolero' }).click()
      await expect(page.getByRole('button', { name: 'Pausar: Bolero' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Tocar: Bolero' })).toBeVisible()
      await semFalhasDeAcessibilidade(page)
      await page.goto('/painel')
      await page.getByRole('navigation', { name: 'Atalhos' }).getByRole('link', { name: 'Adicionar música' }).click()
      await expect(page.getByRole('dialog', { name: 'Nova música' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page).toHaveURL(/repertorio$/)
    })

    test('foto do iPhone e TIFF viram JPG no aparelho antes de enviar', async ({ page }) => {
      const pedidos: { nome: string; formato: string }[] = []
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: true, senhaPropria: true } }))
      await page.route('**/api/bandas', (rota) => rota.fulfill({ json: [{ banda, gestor: true, funcao: null, modulos: ['repertorio'] }] }))
      await page.route('**/api/musicas/banda/7', (rota) => rota.fulfill({ json: [{ id: 1, nome: 'Aquarela', origem: null, status: 'NOVA', tom: null, bpm: null, duracao: null, link: null, letra: null, capa: null, arquivos: [] }] }))
      await page.route('**/api/arquivos', (rota) => {
        pedidos.push(rota.request().postDataJSON())
        return rota.fulfill({ status: 400, json: { status: 400, message: 'Teste.' } })
      })
      await page.goto('/repertorio')
      await page.getByRole('button', { name: 'Aquarela', exact: true }).click()
      await page.getByRole('button', { name: 'Anexar: Aquarela' }).click()
      const janela = page.getByRole('dialog').last()
      for (const [i, foto] of ['foto.heic', 'foto.tif'].entries()) {
        await janela.locator('input[type=file]').setInputFiles(`e2e/fotos/${foto}`)
        await janela.getByRole('button', { name: 'Enviar' }).click()
        await expect.poll(() => pedidos.length).toBe(i + 1)
        expect(pedidos[i]).toMatchObject({ nome: 'foto.jpg', formato: 'image/jpeg' })
      }
    })

    test('convite do sininho abre por cima da tela e entra na banda', async ({ page }) => {
      const pedidos: string[] = []
      let pendentes = [{ id: 3, banda, usuarioGestor: { id: 2, nome: 'Marina Costa' }, status: 'PENDENTE' }]
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: true, senhaPropria: true } }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 1, avisos: [{ id: 9, tipo: 'CONVITE', bandaId: 7, banda: 'Banda Teste', lido: false, criadoEm: new Date().toISOString() }] } }))
      await page.route('**/api/convites/pendentes', (rota) => rota.fulfill({ json: pendentes }))
      await page.route('**/api/convites/3/*', (rota) => {
        pedidos.push(rota.request().url().split('/api')[1])
        pendentes = []
        return rota.fulfill({ status: 200 })
      })
      await page.goto('/configuracoes')
      await page.getByRole('button', { name: /^Avisos/ }).first().click()
      await semFalhasDeAcessibilidade(page)
      await page.getByRole('dialog').getByRole('button', { name: /^Alguém convidou você para entrar na Banda Teste/ }).click()
      const janela = page.getByRole('dialog', { name: 'Convite para a banda' })
      await expect(janela.getByText('Marina Costa convidou você para a banda')).toBeVisible()
      await expect(page).toHaveURL(/configuracoes/)
      await semFalhasDeAcessibilidade(page)
      await janela.getByRole('button', { name: 'Aceitar' }).click()
      await expect(janela).toBeHidden()
      expect(pedidos).toEqual(['/convites/3/aceitar'])
    })

    test('link de convite abre por cima do painel para quem já tem conta', async ({ page }) => {
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: true, senhaPropria: true } }))
      await page.route('**/api/publico/convites/abc', (rota) => rota.fulfill({ json: { banda: 'Banda Teste', generoMusical: null, cidade: null, estado: null, foto: null, convidou: null, expiraEm: '2027-01-04T10:00:00', jaParticipa: false } }))
      let entrou = false
      await page.route('**/api/convites/link/abc/entrar', (rota) => {
        entrou = true
        return rota.fulfill({ json: { bandaId: 7 } })
      })
      await page.goto('/c/abc')
      await expect(page).toHaveURL(/painel\?convite=abc/)
      const janela = page.getByRole('dialog', { name: 'Convite para a banda' })
      await expect(janela.getByText('Convite válido até 4 de janeiro')).toBeVisible()
      await janela.getByRole('button', { name: 'Entrar na banda' }).click()
      await expect(janela).toBeHidden()
      await expect(page).toHaveURL(/painel$/)
      expect(entrou).toBe(true)
    })

    test('vaga abre por cima da busca e volta com o botão do navegador', async ({ page }) => {
      const vaga = { id: 5, titulo: 'Baixista', instrumento: 'Baixo', quantidade: 1, aberta: true, descricao: 'Ensaio às quartas', nivel: null, dataLimite: '2027-01-27', status: 'ABERTA', cidade: 'Montenegro', estado: 'RS',
        banda: { id: 7, nome: 'Banda Teste', generoMusical: 'Rock', endereco: null, foto: null }, combina: { percentual: 80, motivos: ['INSTRUMENTO'] }, candidatura: null, pendentes: null }
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: true, senhaPropria: true } }))
      await page.route('**/api/vagas?*', (rota) => rota.fulfill({ json: { vagas: [vaga], temMais: false } }))
      await page.route('**/api/publico/vagas/5', (rota) => rota.fulfill({ json: vaga }))
      await page.goto('/vagas?aba=procurar')
      await page.getByRole('link', { name: 'Baixista' }).click()
      const janela = page.getByRole('dialog', { name: 'Baixista' })
      await expect(janela.getByText('Até 27 de janeiro')).toBeVisible()
      await semFalhasDeAcessibilidade(page)
      await janela.getByRole('button', { name: 'Quero me candidatar' }).click()
      await expect(page.getByLabel('Mensagem para a banda')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(janela).toBeVisible()
      await page.goBack()
      await expect(janela).toBeHidden()
      await expect(page.getByRole('link', { name: 'Baixista' })).toBeVisible()
    })

    test('bloqueia uma página e desfaz nas configurações', async ({ page }) => {
      const musico = { nome: 'Músico Teste', publico: true, username: 'teste', instrumentos: ['Baixo'], videos: [], bandas: [], temContato: true, foto: null, cidade: null, estado: null, nivel: null, estilos: null, biografia: null, email: null, whatsapp: null }
      let bloqueados: object[] = []
      const pedidos: string[] = []
      await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
      await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
      await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, aceitouTermos: true } }))
      await page.route('**/api/publico/musicos/teste', (rota) => rota.fulfill({ json: musico }))
      await page.route('**/api/bloqueios**', (rota) => {
        const metodo = rota.request().method()
        if (metodo === 'GET') return rota.fulfill({ json: bloqueados })
        pedidos.push(rota.request().postData() ?? metodo)
        bloqueados = metodo === 'POST' ? [{ id: 5, nome: 'Músico Teste', foto: null, banda: false }] : []
        return rota.fulfill({ status: 200 })
      })
      await page.route('**/api/bloqueios/5', (rota) => {
        pedidos.push('DELETE')
        bloqueados = []
        return rota.fulfill({ status: 200 })
      })
      await page.goto('/m/teste')
      await page.getByRole('button', { name: 'Bloquear' }).click()
      await semFalhasDeAcessibilidade(page)
      await page.getByRole('dialog').getByRole('button', { name: 'Bloquear' }).click()
      await page.waitForURL('**/painel')
      await page.goto('/configuracoes')
      await page.getByRole('button', { name: /Bloqueados/ }).click()
      await page.getByRole('button', { name: 'Desbloquear Músico Teste' }).click()
      await expect(page.getByText('Você não bloqueou ninguém')).toBeVisible()
      expect(pedidos).toEqual(['{"origem":"MUSICO","alvo":"teste"}', 'DELETE'])
    })
  })

  test('página inicial deixa experimentar agenda, cachê, músicas e mapa', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-03-10T12:00:00-03:00'))
    await page.route('**/regiao', (rota) => rota.fulfill({ json: { uf: 'RS' } }))
    await page.goto('/')
    const instrumentos = page.getByRole('region', { name: 'Escolha um instrumento' })
    await page.getByRole('button', { name: 'Próximo instrumento' }).click()
    await expect(instrumentos.getByText('Violão', { exact: true })).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(instrumentos.getByText('Guitarra', { exact: true })).toBeVisible()
    await expect(page.getByText('3 de 5 confirmados')).toBeVisible()
    await page.getByRole('button', { name: 'Vou', exact: true }).click()
    await expect(page.getByText('4 de 5 confirmados')).toBeVisible()
    await page.getByRole('button', { name: /17 de março/ }).click()
    await page.getByRole('button', { name: 'Marcar um ensaio' }).click()
    await expect(page.getByRole('button', { name: /17 de março, Ensaio/ })).toBeVisible()

    const parte = page.getByText('Para cada um', { exact: true }).locator('..')
    await expect(parte).toContainText('514')
    await page.getByRole('button', { name: /^Som/ }).click()
    await page.getByRole('button', { name: 'Uma pessoa a menos' }).click()
    await expect(parte).toContainText('762')

    const baixados: string[] = []
    page.on('request', (r) => r.url().endsWith('.mp3') && baixados.push(r.url()))
    await page.getByRole('button', { name: /^The Blue Danube.*Tocar$/ }).click()
    await expect(page.locator('.andamento')).toBeVisible()
    expect(baixados).toHaveLength(1)
    await page.getByRole('button', { name: /^Bella Ciao.*Tocar$/ }).click()
    await page.getByRole('button', { name: /^Bella Ciao.*Pausar$/ }).click()
    await expect(page.getByRole('button', { name: /^Bella Ciao.*Tocar$/ })).toBeVisible()

    await expect(page.getByText('O Music Makers recomenda')).toBeVisible()
    await page.getByRole('button', { name: 'Ravi Alves, Teclado, Pelotas, 55%' }).click()
    await expect(page.getByText('Teclado · Pelotas')).toBeVisible()
    await expect(page.getByText('O Music Makers recomenda')).toBeHidden()
    await semFalhasDeAcessibilidade(page)
  })

  test('página que não existe toca a trilha só quando a pessoa pede', async ({ page }) => {
    const baixados: string[] = []
    page.on('request', (r) => r.url().endsWith('.mp3') && baixados.push(r.url()))
    await page.goto('/nao-existe')
    await expect(page.getByRole('link', { name: 'CC BY 4.0' })).toBeVisible()
    expect(baixados).toHaveLength(0)
    await page.getByRole('button', { name: 'Ouvir uma música' }).click()
    await expect.poll(() => baixados.length).toBe(1)
    await page.getByRole('button', { name: 'Parar a música' }).click()
    await expect(page.getByRole('button', { name: 'Ouvir uma música' })).toBeVisible()
    await semFalhasDeAcessibilidade(page)
  })

  test('buscadores e redes sociais acham o que precisam', async ({ request }) => {
    const html = await (await request.get('/')).text()
    const imagem = html.match(/og:image" content="https:\/\/[^/]+([^"]+)"/)![1]
    expect((await request.get(imagem)).headers()['content-type']).toBe('image/jpeg')
    expect(JSON.parse(html.match(/ld\+json">([\s\S]+?)<\/script>/)![1]).name).toBe('Music Makers')
    expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap.xml')
    for (const [, caminho] of (await (await request.get('/sitemap.xml')).text()).matchAll(/<loc>https:\/\/[^/]+([^<]+)/g)) {
      expect((await request.get(caminho)).status(), caminho).toBe(200)
    }
  })

  test('convidado pula a primeira pergunta, confirma o e-mail e volta para o convite', async ({ page }) => {
    const conta = { id: 9, nome: 'Ana Teste', username: 'ana', email: 'ana@exemplo.invalid', tipoUsuario: 'MUSICO', membroId: null, bandaId: null, gestor: false, convitesPendentes: 0, idioma: 'pt-BR', pronto: false, demonstracao: false, aceitouTermos: true, senhaPropria: true, palcoEscondido: '', emailsDesligados: '', foto: null, admin: false }
    const enviados: { tipoUsuario?: string; email?: string }[] = []
    await page.route('**/api/publico/convites/*', (rota) => rota.fulfill({ json: { banda: 'Banda Teste', generoMusical: null, cidade: null, estado: null, foto: null, cor: null, convidou: null, expiraEm: '2030-01-04T10:00:00', jaParticipa: false } }))
    await page.route('**/api/conta', (rota) => {
      enviados.push(rota.request().postDataJSON())
      return rota.fulfill({ status: 200 })
    })
    await page.route('**/api/conta/verificacao', (rota) => {
      enviados.push(rota.request().postDataJSON())
      return rota.fulfill({ json: { email: conta.email, usuario: conta } })
    })
    await page.goto('/c/convite-de-teste-com-vinte')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await page.getByLabel('E-mail').fill(conta.email)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Nome').fill(conta.nome)
    await page.keyboard.press('Enter')
    await page.getByLabel('Senha', { exact: true }).fill('uma-senha-boa')
    await page.getByLabel('Confirmar senha').fill('uma-senha-boa')
    await page.getByRole('checkbox', { name: /Aceito os/ }).check()
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByRole('heading', { name: 'Verifique seu e-mail' })).toBeVisible()
    await page.goto('/verificar#token=certo')
    await page.getByRole('button', { name: 'Confirmar e-mail' }).click()
    await expect(page).toHaveURL(/\/c\/convite-de-teste-com-vinte$/)
    expect(enviados.map(({ tipoUsuario, email }) => [tipoUsuario, email])).toEqual([['MUSICO', conta.email], [undefined, conta.email]])
  })

  test('convite largado não muda o próximo cadastro', async ({ page }) => {
    await page.route('**/api/publico/convites/*', (rota) => rota.fulfill({ json: { banda: 'Banda Teste', generoMusical: null, cidade: null, estado: null, foto: null, cor: null, convidou: null, expiraEm: '2030-01-04T10:00:00', jaParticipa: false } }))
    await page.goto('/c/convite-de-teste-com-vinte')
    await page.getByRole('main').getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/entrar$/)
    await page.goto('/')
    await page.getByRole('link', { name: 'Criar conta' }).first().click()
    await expect(page.getByText('Gestor de banda')).toBeVisible()
  })

  test('cadastro pede o tipo de conta e a mesma senha duas vezes', async ({ page }) => {
    let enviados = 0
    await page.route('**/api/conta', (rota) => {
      enviados++
      return rota.fulfill({ status: 204 })
    })
    await page.goto('/cadastro')
    await semFalhasDeAcessibilidade(page)
    await page.getByText('Músico', { exact: true }).click()
    const continuar = page.getByRole('button', { name: 'Continuar', exact: true })
    await continuar.click()
    await expect(page.getByText('Preencha o campo que falta')).toBeVisible()
    await page.getByLabel('E-mail').fill('ana@exemplo.invalid')
    await semFalhasDeAcessibilidade(page)
    await continuar.click()
    await expect(page.getByLabel('Nome')).toBeFocused()
    await page.getByLabel('Nome').fill('Ana Teste')
    // Voltar não perde o que foi escrito
    await page.goBack()
    await expect(page.getByLabel('E-mail')).toHaveValue('ana@exemplo.invalid')
    await continuar.click()
    await expect(page.getByLabel('Nome')).toBeFocused()
    await expect(page.getByLabel('Nome')).toHaveValue('Ana Teste')
    await page.keyboard.press('Enter')
    const senha = page.getByLabel('Senha', { exact: true })
    await expect(page.getByText('Use 8 caracteres ou mais')).toBeHidden()
    await senha.fill('curta')
    await expect(page.getByText('Use 8 caracteres ou mais')).toBeVisible()
    await senha.fill('uma-senha-boa')
    await expect(page.getByText('Use 8 caracteres ou mais')).toBeHidden()
    await page.getByLabel('Confirmar senha').fill('outra-senha')
    const criar = page.getByRole('button', { name: 'Criar conta' })
    await criar.click()
    await expect(page.getByText('Preencha o campo que falta')).toBeVisible()
    await page.getByRole('checkbox', { name: /Aceito os/ }).check()
    await criar.click()
    await expect(page.getByText('As senhas não são iguais')).toBeVisible()
    expect(enviados).toBe(0)
    await page.getByLabel('Confirmar senha').fill('uma-senha-boa')
    await criar.click()
    await expect(page.getByRole('heading', { name: 'Verifique seu e-mail' })).toBeVisible()
    await semFalhasDeAcessibilidade(page)
  })
})

test('demonstração mostra a banda e não deixa mudar nada', async ({ page }) => {
  await page.goto('/painel')
  await expect(page.getByText('Demonstração com uma banda fictícia')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await page.goto('/agenda')
  await mostraFestival(page)
  await semFalhasDeAcessibilidade(page)
  await page.goto('/repertorio')
  await expect(page.getByText('Paradise City')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  // Quem canta vê a letra e o que é de todos; o resto fica a um toque
  await page.getByRole('button', { name: 'Paradise City', exact: true }).click()
  const arquivos = page.getByRole('dialog', { name: 'Paradise City' })
  await expect(arquivos.getByText('Tablatura · Guitarra')).toBeHidden()
  await semFalhasDeAcessibilidade(page)
  const [pdf] = await Promise.all([
    page.context().waitForEvent('response', (r) => r.url().includes('/demo/letra.pdf?musica=')),
    arquivos.getByRole('button', { name: 'Letra · Vocal: letra.pdf', exact: true }).click(),
  ])
  expect(pdf.status()).toBe(200)
  expect(pdf.headers()['content-type']).toBe('application/pdf')
  await page.bringToFront()
  await arquivos.getByRole('button', { name: /^Dos outros/ }).click()
  await expect(arquivos.getByText('Tablatura · Guitarra')).toBeVisible()
  await page.goto('/caixa')
  await expect(page.getByText('Cordas e baquetas')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  // Endereço antigo da tela, que ainda está em notificações já enviadas
  await page.goto('/membros')
  await expect(page.getByRole('heading', { level: 1, name: 'Paradise Cover' })).toBeVisible()
  await expect(page.getByText('Rafael Lima')).toBeVisible()
  await semFalhasDeAcessibilidade(page)

  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Mudar nome' }).click()
  await page.getByRole('button', { name: 'Salvar' }).last().click()
  await expect(page.getByText('A demonstração é só para visualização')).toBeVisible()
})

test('histórico mostra quem mexeu e filtra por tela e pessoa', async ({ page }) => {
  await page.goto('/banda')
  await page.getByRole('link', { name: 'Histórico' }).click()
  const linhas = page.locator('main li:has(time)')
  await expect(linhas.filter({ hasText: 'Rafael Lima excluiu a música Live and Let Die' })).toBeVisible()
  await expect(page.locator('main li li').filter({ hasText: /85,90.*95,90/ }).locator('del')).toContainText('85,90')
  await expect(page.getByText('Entrou: Paradise City')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await escolhe(page, 'Tela', 'Repertório')
  await expect(linhas).toHaveCount(2)
  await escolhe(page, 'Pessoa', 'Téo Martins')
  await expect(linhas).toHaveCount(1)
  await expect(linhas).toContainText('November Rain')
  await escolhe(page, 'Tela', 'Financeiro')
  await expect(page.getByText('Nenhum resultado com esse filtro.')).toBeVisible()
})

test('modo palco passa as músicas e volta com o botão do navegador', async ({ page }) => {
  await page.goto('/agenda')
  await mostraFestival(page)
  await page.getByRole('link', { name: 'Festival de Verão', exact: true }).click()
  await page.getByRole('button', { name: 'Modo palco' }).click()
  const palco = page.getByRole('dialog', { name: 'Modo palco' })
  await expect(palco.getByRole('heading')).toHaveText('Welcome to the Jungle')
  await expect(palco.getByRole('button', { name: 'Música anterior' })).toBeDisabled()
  await semFalhasDeAcessibilidade(page)
  // O pedal Bluetooth manda teclas de virar página. O espaço não aperta botão nenhum
  await page.keyboard.press('PageDown')
  await expect(palco.getByRole('heading')).toHaveText('Sweet Child O\' Mine')
  await page.keyboard.press('PageUp')
  await expect(palco.getByRole('heading')).toHaveText('Welcome to the Jungle')
  await page.keyboard.press('Space')
  await expect(palco.getByRole('heading')).toHaveText('Sweet Child O\' Mine')
  // Cada pessoa esconde o que não usa
  await expect(palco.getByText('Tom', { exact: true })).toBeVisible()
  await palco.getByRole('button', { name: 'Editar' }).click()
  await palco.getByRole('switch', { name: 'Tom' }).click()
  await semFalhasDeAcessibilidade(page)
  await page.keyboard.press('Escape')
  await expect(palco.getByText('Tom', { exact: true })).toBeHidden()
  await expect(palco.getByRole('timer')).toBeVisible()
  await page.goBack()
  await expect(palco).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Setlist' })).toBeVisible()
  // Sair pelo X não deixa um "voltar" sobrando
  await page.getByRole('button', { name: 'Modo palco' }).click()
  await palco.getByRole('button', { name: 'Sair do modo palco' }).click()
  await expect(palco).toBeHidden()
  // A janela some um instante antes de o endereço mudar
  await expect(page).not.toHaveURL(/palco/)
  await page.goBack()
  await expect(page).toHaveURL(/\/agenda$/)
})

test('no palco a letra curta cresce, e o acorde não abre buraco nem cobre outro', async ({ page, context }, info) => {
  const letra = ['      G        C#m7(9)', 'Letra inventada para testar', '           Am7 D/F#            G', 'Volta comigo e canta mais uma vez'].join('\n')
  await context.route('**/api/eventos/**', async (rota) => {
    const resposta = await rota.fetch()
    const troca = (chave: string, valor: unknown) => (chave === 'letra' && valor ? letra : valor)
    await rota.fulfill({ response: resposta, body: JSON.stringify(await resposta.json(), troca) })
  })
  await page.goto('/agenda')
  await page.getByRole('link', { name: 'Festival de Verão', exact: true }).click()
  await page.getByRole('button', { name: 'Modo palco' }).click()
  const palco = page.getByRole('dialog', { name: 'Modo palco' })
  for (let i = 0; i < 3; i++) await palco.getByRole('button', { name: 'Próxima música' }).click()
  const regiao = palco.getByRole('region', { name: 'Letra e cifra' })
  await expect(regiao).toContainText('inventada')
  const mede = () => regiao.evaluate((el) => {
    const daParte = (no: Node) => {
      const trecho = document.createRange()
      trecho.selectNodeContents(no)
      return trecho.getBoundingClientRect()
    }
    const fonte = parseFloat(getComputedStyle(el.querySelector('p')!).fontSize)
    const acordes = [...el.querySelectorAll('b')].filter((b) => b.textContent!.trim()).map(daParte)
    const cobre = acordes.some((a, i) => acordes.some((b, j) => i !== j && Math.abs(a.top - b.top) < 5 && a.left < b.right && b.left < a.right))
    const palavra = [...el.querySelectorAll('p > span')].find((p) => p.textContent!.includes('inventad'))!
    return { fonte, cobre, largura: palavra.getBoundingClientRect().width / fonte, sobra: el.scrollWidth - el.clientWidth }
  })
  const medida = await mede()
  expect(medida).toMatchObject({ cobre: false, sobra: 0 })
  // "inventada" com o acorde na última sílaba ocupa só o tamanho da palavra
  expect(medida.largura).toBeLessThan(5.5)
  // 1,75rem, e não o 1,375 de antes no celular
  if (info.project.name === 'celular') expect(medida.fonte).toBe(28)
  await palco.getByRole('button', { name: 'Aumentar a letra' }).click()
  expect(await mede()).toMatchObject({ cobre: false, sobra: 0 })
})

test('modo palco mostra a letra com os acordes e rola sozinho', async ({ page }, info) => {
  if (info.project.name === 'computador') await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/agenda')
  await mostraFestival(page)
  await page.getByRole('link', { name: 'Festival de Verão', exact: true }).click()
  await page.getByRole('button', { name: 'Modo palco' }).click()
  const palco = page.getByRole('dialog', { name: 'Modo palco' })
  for (let i = 0; i < 3; i++) await palco.getByRole('button', { name: 'Próxima música' }).click()
  const letra = palco.getByRole('region', { name: 'Letra e cifra' })
  await expect(letra).toContainText('amigos')
  await expect(letra.getByText('Em', { exact: true }).first()).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  // Na tela larga a música inteira aparece em colunas, sem rolar. Com a letra maior, volta a rolar
  if (info.project.name === 'computador') await expect(palco.getByRole('button', { name: 'Rolar', exact: true })).toHaveCount(0)
  for (let i = 0; i < 4; i++) await palco.getByRole('button', { name: 'Aumentar a letra' }).evaluate((b: HTMLButtonElement) => b.click())
  const barra = palco.getByRole('slider', { name: 'Velocidade da letra' })
  await barra.press('End')
  await expect(barra).toHaveAttribute('aria-valuetext', '4x')
  await barra.dblclick()
  await expect(barra).toHaveAttribute('aria-valuetext', '1x')
  await barra.press('End')
  // Setas na barra mudam a velocidade, não a música. E cada música lembra a sua
  await expect(palco.getByRole('heading')).toHaveText('Luz do Porto')
  await palco.getByRole('button', { name: 'Próxima música' }).click()
  await palco.getByRole('button', { name: 'Música anterior' }).click()
  await expect(barra).toHaveAttribute('aria-valuetext', '4x')
  await palco.getByRole('button', { name: 'Rolar', exact: true }).click()
  await expect.poll(() => letra.evaluate((e) => e.scrollTop)).toBeGreaterThan(5)
  await palco.getByRole('button', { name: 'Parar' }).click()
  // Com a letra maior que a tela, o pedal desce a letra antes de trocar de música
  await letra.evaluate((e) => { e.scrollTop = 0 })
  await letra.press('PageDown')
  await expect.poll(() => letra.evaluate((e) => e.scrollTop)).toBeGreaterThan(50)
  await expect(palco.getByRole('heading')).toHaveText('Luz do Porto')
  await letra.evaluate((e) => { e.scrollTop = e.scrollHeight })
  await letra.press('ArrowDown')
  await expect(palco.getByRole('heading')).not.toHaveText('Luz do Porto')
  await palco.press('PageUp')
  await expect(palco.getByRole('heading')).toHaveText('Luz do Porto')
  expect(await palco.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  expect(await letra.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
})

test('show vira proposta e recibo em PDF', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  await page.goto('/agenda')
  await mostraFestival(page)
  await page.getByRole('link', { name: 'Festival de Verão', exact: true }).click()
  await page.getByRole('button', { name: 'Proposta ou recibo' }).click()
  const janela = page.getByRole('dialog', { name: 'Proposta ou recibo' })
  await semFalhasDeAcessibilidade(page)
  await janela.getByLabel('Valor').fill('')
  await janela.getByRole('button', { name: 'Gerar PDF' }).click()
  await expect(janela.getByRole('alert')).toBeVisible()
  await janela.getByRole('button', { name: 'Recibo' }).click()
  await janela.getByLabel('Quem pagou').fill('Bar do Porto 🎸 Ltda.')
  await janela.getByLabel('Valor').fill('150000')
  await janela.getByLabel('Observação').fill(`Pago em duas vezes.\n${'x'.repeat(200)}\n${'linha\n'.repeat(60)}`)
  await semFalhasDeAcessibilidade(page)
  const [baixado] = await Promise.all([page.waitForEvent('download'), janela.getByRole('button', { name: 'Gerar PDF' }).click()])
  expect(baixado.suggestedFilename()).toMatch(/^Recibo - Paradise Cover - \d{4}-\d\d-\d\d\.pdf$/)
  const pdf = await readFile(await baixado.path())
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  expect(pdf.length).toBeGreaterThan(5000)
  await expect(janela).toBeHidden()
})

test('cidade sugere pela lista e já preenche o estado', async ({ page }) => {
  await page.goto('/perfil')
  const cidade = page.getByLabel('Cidade', { exact: true })
  const estado = page.getByRole('button', { name: /^Estado: / })
  await estado.click()
  await page.getByRole('combobox', { name: 'Buscar' }).fill('parana')
  await expect(page.getByRole('option')).toHaveCount(1)
  await semFalhasDeAcessibilidade(page)
  await page.keyboard.press('Enter')
  await expect(estado).toHaveText('PR')
  await expect(cidade).toHaveValue('')
  await cidade.fill('sao leop')
  await expect(page.getByRole('option')).toHaveCount(0)
  await page.getByRole('button', { name: 'Salvar' }).last().click()
  await expect(page.getByText('Escolha uma cidade da lista')).toBeVisible()
  await escolhe(page, 'Estado', 'Rio Grande do Sul RS')
  await cidade.fill('sao leop')
  await page.getByRole('option', { name: 'São Leopoldo RS' }).click()
  await expect(cidade).toHaveValue('São Leopoldo')
  await expect(estado).toHaveText('RS')
  // No pé da tela a lista abre para cima
  await cidade.evaluate((campo) => campo.scrollIntoView({ block: 'end' }))
  await cidade.evaluate((campo) => scrollBy(0, campo.getBoundingClientRect().bottom - innerHeight + 90))
  await cidade.fill('santa mari')
  await expect(page.getByRole('option').first()).toBeVisible()
  expect((await page.getByRole('option').last().boundingBox())!.y).toBeLessThan((await cidade.boundingBox())!.y)
  await semFalhasDeAcessibilidade(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(cidade).toHaveValue(/^Santa Mari/)
  const whatsapp = page.getByLabel('WhatsApp (opcional)')
  await whatsapp.fill('tel 5199')
  await expect(whatsapp).toHaveValue('(51) 99')
  await page.getByRole('button', { name: 'Salvar' }).last().click()
  await expect(page.getByText('O número está incompleto')).toBeVisible()
})

test('trocar o mês do financeiro não some com os números enquanto o novo não chega', async ({ page }) => {
  await page.goto('/caixa')
  const resumo = page.getByRole('region', { name: 'Resumo' })
  const antes = await resumo.innerText()
  let solta = () => {}
  const espera = new Promise<void>((pronto) => { solta = pronto })
  await page.route('**/api/financeiro/banda/*?*', async (rota) => { await espera; await rota.continue() })
  await escolhe(page, 'Período', 'Mês passado')
  await expect(page.locator('[aria-busy=true]')).toBeVisible()
  expect(await resumo.innerText()).toBe(antes)
  solta()
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
  expect(await resumo.innerText()).not.toBe(antes)
})

test('lista abre pelo teclado e fecha sem mudar nada', async ({ page }) => {
  await page.goto('/caixa')
  await expect(page.getByRole('heading', { name: 'Lançamentos' })).toBeVisible()
  const periodo = page.getByRole('button', { name: /^Período: / })
  await periodo.press('Enter')
  await expect(page.getByRole('listbox', { name: 'Período' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(periodo).toBeFocused()
  await expect(periodo).toHaveText('Este mês')
  await expect(periodo).toHaveAttribute('aria-expanded', 'false')
  await periodo.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(periodo).toHaveText('Mês passado')
})

test('janela abre o calendário e fecha ao clicar fora', async ({ page }) => {
  await page.goto('/caixa')
  await page.getByRole('button', { name: 'Novo lançamento' }).first().click()
  const lancar = page.getByRole('dialog', { name: 'Novo lançamento' })
  await lancar.getByRole('button', { name: /^Dia/ }).click()
  await semFalhasDeAcessibilidade(page)
  await page.getByRole('dialog', { name: 'Dia' }).getByRole('button', { name: /, 15 de/ }).click()
  await expect(lancar.getByRole('button', { name: /^Dia: 15\// })).toBeVisible()
  await lancar.getByRole('button', { name: /^Dia/ }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Dia' })).toBeHidden()
  await expect(lancar).toBeVisible()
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
  await page.goto('/agenda')
  await mostraFestival(page)
  await page.goto('/repertorio')
  await expect(page.getByText('Paradise City')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Sem internet')).toBeVisible()
  await expect(page.getByText('Paradise City')).toBeVisible()
  await page.getByRole('link', { name: 'Agenda' }).first().click()
  await mostraFestival(page)
  await context.setOffline(false)
  // Sem rede, a resposta se perderia
  await page.goto('/painel')
  await expect(page.getByRole('button', { name: 'Talvez' }).first()).toBeEnabled()
  await context.setOffline(true)
  await expect(page.getByRole('button', { name: 'Talvez' }).first()).toBeDisabled()
  await expect(page.getByText('Responda quando a conexão voltar.').first()).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByRole('button', { name: 'Talvez' }).first()).toBeEnabled()
})

test('sinal ruim mostra o que já está no aparelho', async ({ page, context }) => {
  await page.goto('/repertorio')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.goto('/repertorio')
  await expect(page.getByText('Paradise City')).toBeVisible()
  // O app manda isto sozinho ao abrir com uma conta de verdade: não é mudança da pessoa
  await page.evaluate(() => fetch('/api/conta/acesso', { method: 'POST' }))
  // Nada responde: nem a página, nem os dados
  await context.route('**/*', () => {})
  await page.reload({ waitUntil: 'commit' })
  await expect(page.getByText('Paradise City')).toBeVisible({ timeout: 10_000 })
})

test('sinal ruim avisa que está atualizando e troca pelo novo quando chega', async ({ page, context }) => {
  await page.goto('/repertorio')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.goto('/repertorio')
  await expect(page.getByText('Paradise City')).toBeVisible()
  let responde = () => {}
  const chegou = new Promise<void>((segue) => (responde = segue))
  await context.route('**/api/musicas/banda/*', async (rota) => {
    const resposta = await rota.fetch()
    const corpo = await resposta.text()
    await chegou
    await rota.fulfill({ response: resposta, body: corpo.replace('Paradise City', 'Cidade Nova') })
  })
  await page.reload()
  await expect(page.getByText('Paradise City')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Atualizando')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  responde()
  await expect(page.getByText('Cidade Nova')).toBeVisible()
  await expect(page.getByText('Atualizando')).toBeHidden()
})

test('sem internet, vagas e perfil dizem o que houve', async ({ page, context }) => {
  await page.goto('/agenda')
  await page.evaluate(() => navigator.serviceWorker.ready)
  // Abre as duas uma vez, para o código delas ficar no aparelho
  for (const caminho of ['/vagas?aba=procurar', '/perfil', '/agenda']) {
    await page.goto(caminho)
    await page.waitForLoadState('networkidle')
  }
  await context.setOffline(true)
  for (const caminho of ['/vagas?aba=procurar', '/perfil']) {
    await page.goto(caminho)
    await expect(page.getByText('Não foi possível conectar ao servidor').first()).toBeVisible()
  }
  await context.setOffline(false)
})

test('a internet cai logo depois da primeira visita, e o app abre mesmo assim', async ({ page, context }) => {
  await page.goto('/painel')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('site')).keys()).length)).toBeGreaterThan(3)
  await context.setOffline(true)
  await page.goto('/agenda')
  await expect(page.getByRole('heading', { name: 'Sem internet' })).toBeVisible()
  await context.setOffline(false)
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.getByRole('heading', { name: 'Agenda', level: 1 })).toBeVisible()
})

test('endereço que não existe responde 404, e os do site não', async ({ request }) => {
  // Rota nova em main.tsx precisa entrar em SiteConfig.java ou PaginaController.java
  const rotas = [...(await readFile('src/main.tsx', 'utf8')).matchAll(/path: '(\/[^:']*)'/g)].map((r) => r[1])
  expect(rotas.length).toBeGreaterThan(20)
  const respostas = await Promise.all([...rotas, '/agenda/1', '/vagas/1'].map(async (r) => `${r} ${(await request.get(r)).status()}`))
  expect(respostas.filter((r) => !r.endsWith(' 200'))).toEqual([])
  expect((await request.get('/nada-aqui')).status()).toBe(404)
})

test('sair apaga o que estava guardado no aparelho', async ({ browser }) => {
  // Contexto próprio, para o sair não derrubar a sessão dos outros testes
  const page = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage()
  await page.goto('/')
  await page.getByRole('button', { name: 'Ver uma demonstração' }).click()
  await expect(page.getByText('Demonstração com uma banda fictícia')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.goto('/agenda')
  await mostraFestival(page)
  await page.goto('/configuracoes')
  await page.getByRole('main').getByRole('button', { name: 'Sair', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sair', exact: true }).click()
  await expect(page).toHaveURL(/\/entrar|\/$/)
  expect(await page.evaluate(() => caches.has('dados'))).toBe(false)
})

test('nome da música sugere e preenche o resto', async ({ page }) => {
  await page.route('**/api/musicas/busca**', (rota) =>
    rota.fulfill({ json: [
      { id: 1, nome: 'Tempo Perdido', artista: 'Legião Urbana', duracao: 300, link: 'https://www.deezer.com/track/1', capa: null },
      { id: 2, nome: 'Tempo Perdido (Ao Vivo)', artista: 'Legião Urbana', duracao: 250, link: 'https://www.deezer.com/track/2' },
    ] }))
  await page.route('**/api/musicas/busca/1/andamento', (rota) => rota.fulfill({ json: 93 }))
  await page.route('**/api/musicas/busca/2/andamento', (rota) => rota.fulfill({ json: 0 }))
  await page.goto('/repertorio')
  await page.getByRole('button', { name: 'Nova música' }).first().click()
  const nova = page.getByRole('dialog', { name: 'Nova música' })
  const nome = nova.getByLabel('Nome da música')
  await nome.fill('tempo per')
  await nova.getByRole('option', { name: 'Tempo Perdido Legião Urbana', exact: true }).click()
  await expect(nome).toHaveValue('Tempo Perdido')
  await expect(nova.getByLabel('Artista')).toHaveValue('Legião Urbana')
  await expect(nova.getByLabel('Duração')).toHaveValue('5:00')
  await expect(nova.getByLabel('Batida')).toHaveValue('93')
  await nome.fill('tempo perd')
  await expect(nova.getByRole('listbox').getByRole('option')).toHaveCount(2)
  await semFalhasDeAcessibilidade(page)
  await page.keyboard.press('Escape')
  await expect(nova.getByRole('listbox').getByRole('option')).toHaveCount(0)
  await expect(nova).toBeVisible()
  await nome.fill('tempo perdi')
  await expect(nova.getByRole('listbox').getByRole('option')).toHaveCount(2)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(nova.getByLabel('Duração')).toHaveValue('4:10')
  await expect(nova.getByLabel('Batida')).toHaveValue('')
  await expect(nova.getByLabel('Link')).toHaveValue('https://www.deezer.com/track/2')
})

test('caixa mostra o saldo de cada mês e filtra pelo toque', async ({ page }) => {
  await page.goto('/caixa')
  const meses = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Entradas e saídas' }) }).getByRole('button')
  await expect(meses).toHaveCount(6)
  await expect(meses.last()).toHaveAttribute('aria-pressed', 'true')
  await meses.nth(1).click()
  await expect(meses.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Aluguel do estúdio')).toHaveCount(1)
  await expect(meses.nth(1)).toHaveAccessibleName(/Entradas R\$\s0,00, Saídas R\$\s240,00, Saldo -R\$\s240,00/)
  await expect(page.getByRole('heading', { name: /^Saldo de / })).toBeVisible()
  await page.getByRole('button', { name: 'Esconder os valores' }).click()
  await expect(meses.nth(1)).not.toHaveAccessibleName(/240/)
  await semFalhasDeAcessibilidade(page)
})

test('financeiro separa o que falta acertar e baixa a planilha', async ({ page }) => {
  await page.goto('/caixa')
  await escolhe(page, 'Período', 'Tudo')
  await expect(page.getByRole('heading', { name: 'Saldo geral' })).toBeVisible()
  const lista = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Lançamentos' }) })
  const sinal = lista.getByRole('button', { name: 'Editar: Sinal do Festival de Verão' }).first()
  await expect(lista.getByText('Cordas e baquetas')).toBeVisible()
  await expect(sinal).toBeHidden()
  await expect(page.getByRole('button', { name: '2 a acertar' })).toBeVisible()
  await escolhe(page, 'Situação', 'Pendentes')
  await expect(sinal).toBeVisible()
  await expect(lista.getByText('Cordas e baquetas')).toBeHidden()
  const integrantes = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Pago para cada integrante' }) })
  await expect(integrantes.getByRole('listitem')).toHaveText([/Rafael Lima.*400,00/, /Bia Souza.*A pagar.*400,00/])
  const [planilha] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar Excel' }).click()])
  expect(planilha.suggestedFilename()).toBe('Financeiro - Paradise Cover - Tudo.xlsx')
  expect((await readFile(await planilha.path())).subarray(0, 2).toString()).toBe('PK')
})

test('proposta sai sem show, e o sinal não passa do valor', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  await page.goto('/caixa')
  await page.getByRole('button', { name: 'Proposta ou recibo' }).click()
  const janela = page.getByRole('dialog', { name: 'Proposta ou recibo' })
  await janela.getByLabel('Nome do evento').fill('Baile')
  await janela.getByLabel('Valor').fill('100000')
  await janela.getByLabel('Sinal').fill('200000')
  await semFalhasDeAcessibilidade(page)
  await janela.getByRole('button', { name: 'Gerar PDF' }).click()
  await expect(janela.getByText('O sinal precisa ser menor')).toBeVisible()
  await janela.getByLabel('Sinal').fill('30000')
  await janela.getByLabel('Local').fill('Clube')
  await janela.getByLabel('Forma de pagamento').fill('Pix')
  await janela.getByLabel('Condições').fill('Som e luz por conta da banda.\nAlimentação por conta do contratante.\nMontagem a partir das 18:00.\nEstacionamento para dois carros.')
  const [baixado] = await Promise.all([page.waitForEvent('download'), janela.getByRole('button', { name: 'Gerar PDF' }).click()])
  expect(baixado.suggestedFilename()).toMatch(/^Proposta - Paradise Cover - /)
  // As assinaturas não podem ir sozinhas para outra folha
  expect((await PDFDocument.load(await readFile(await baixado.path()))).getPageCount()).toBe(1)
})

test('valor por extenso', () => {
  const casos: [number, string, string][] = [
    [1, 'um real', 'one Brazilian real'],
    [0.5, 'cinquenta centavos', 'fifty centavos'],
    [100, 'cem reais', 'one hundred Brazilian reais'],
    [1200, 'mil e duzentos reais', 'one thousand two hundred Brazilian reais'],
    [1234.56, 'mil duzentos e trinta e quatro reais e cinquenta e seis centavos', 'one thousand two hundred thirty-four Brazilian reais and fifty-six centavos'],
    [21005.01, 'vinte e um mil e cinco reais e um centavo', 'twenty-one thousand five Brazilian reais and one centavo'],
    [2000000, 'dois milhões de reais', 'two million Brazilian reais'],
    [1100000, 'um milhão e cem mil reais', 'one million one hundred thousand Brazilian reais'],
  ]
  for (const [valor, pt, en] of casos) {
    expect(extenso(valor, 'pt-BR')).toBe(pt)
    expect(extenso(valor, 'en')).toBe(en)
  }
})

test('agenda mostra os feriados e vagas oferecem aviso', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-10T12:00:00-03:00'))
  // A reserva da demonstração anda com a data de hoje e pode cair nos dias deste teste
  await page.route('**/api/negociacoes/**', (rota) => rota.fulfill({ json: [] }))
  await page.goto('/agenda')
  await expect(page.getByRole('list', { name: 'Feriados do mês' }).getByRole('listitem')).toHaveText(['8, Carnaval', '9, Carnaval'])
  await page.getByRole('button', { name: /9 de fevereiro, Carnaval/ }).click()
  await expect(page.getByRole('heading', { name: 'Terça-feira, 9 de fevereiro · Carnaval' })).toBeVisible()
  // Dia livre que ainda não passou já abre para marcar
  await page.getByRole('button', { name: /12 de fevereiro/ }).click()
  await expect(page.getByRole('dialog', { name: 'Novo compromisso' }).getByRole('button', { name: 'Dia: 12/02/2027' })).toBeVisible()
  await page.keyboard.press('Escape')
  await semFalhasDeAcessibilidade(page)
  await page.goto('/vagas?aba=procurar')
  await page.getByRole('button', { name: 'Avisar de vagas novas' }).click()
  await expect(page.getByText('A demonstração é só para visualização')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
})

test.describe('sininho', () => {
  test.use({ serviceWorkers: 'block' })
  test('avisos somem um a um, respondem ali mesmo e levam ao assunto', async ({ page }) => {
    const pedidos: string[] = []
    const base = { bandaId: null, banda: null, pessoaId: null, pessoa: null, foto: null, alvoId: null, assunto: null, quando: null, resposta: null, lido: false, criadoEm: new Date().toISOString() }
    let avisos = [
      { ...base, id: 4, tipo: 'EVENTO_NOVO', bandaId: 99, banda: 'Trio', pessoa: 'Ana', alvoId: 50, assunto: 'SHOW', quando: '2027-01-10T20:00:00' },
      { ...base, id: 3, tipo: 'EVENTO_CANCELADO', bandaId: 99, banda: 'Trio', pessoa: 'Ana', alvoId: 51, assunto: 'Baile', quando: '2027-01-11T20:00:00' },
      { ...base, id: 2, tipo: 'COMUNICADO', assunto: 'Recado para todos' },
      { ...base, id: 1, tipo: 'CONVITE_ACEITO', bandaId: 99, banda: 'Trio', pessoaId: 5, pessoa: 'Caio' },
    ]
    await page.route('**/api/avisos**', (rota) => rota.request().method() === 'GET' ? rota.fulfill({ json: { naoLidos: avisos.length, avisos } }) : rota.fulfill({ status: 200 }))
    await page.route(/\/api\/(avisos\/\d+|avisos|eventos\/50\/presenca)$/, (rota) => {
      if (rota.request().method() === 'GET') return rota.fallback()
      const caminho = rota.request().url().split('/api')[1]
      pedidos.push(`${rota.request().method()} ${caminho}`)
      if (rota.request().method() === 'DELETE') avisos = avisos.filter((a) => caminho !== '/avisos' && !caminho.endsWith(`/${a.id}`))
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/configuracoes')
    await page.getByRole('button', { name: /^Avisos/ }).locator('visible=true').click()
    const painel = page.getByRole('dialog', { name: 'Avisos', exact: true })
    await expect(painel.getByRole('listitem')).toHaveCount(4)
    await semFalhasDeAcessibilidade(page)
    await painel.getByRole('button', { name: 'Vou', exact: true }).click()
    await expect(painel.getByRole('listitem')).toHaveCount(3)
    await painel.getByRole('button', { name: /^Apagar aviso: Ana cancelou/ }).click()
    await expect(painel.getByRole('listitem')).toHaveCount(2)
    await painel.getByRole('button', { name: /^Recado para todos/ }).click()
    await page.getByRole('dialog', { name: 'Music Makers' }).getByRole('button', { name: 'Fechar' }).click()
    await expect(painel.getByRole('listitem')).toHaveCount(1)
    await painel.getByRole('button', { name: /^Caio entrou na banda Trio/ }).click()
    await expect(page).toHaveURL(/banda\?pessoa=5/)
    expect(pedidos).toEqual(['PUT /eventos/50/presenca', 'DELETE /avisos/4', 'DELETE /avisos/3', 'DELETE /avisos/2', 'DELETE /avisos/1'])
  })
})

test('salvar do perfil só aparece quando algo muda', async ({ page }) => {
  await page.goto('/perfil')
  const salvar = page.getByRole('button', { name: 'Salvar', exact: true })
  const mostra = page.getByRole('switch', { name: 'Mostrar WhatsApp' })
  await expect(mostra).toBeVisible()
  await expect(salvar).toHaveCount(0)
  await mostra.click()
  await expect(salvar).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await mostra.click()
  await expect(salvar).toHaveCount(0)
})

test('dono escolhe quem fica antes de sair e dá o cargo com prazo', async ({ page }) => {
  await page.goto('/banda')
  await page.getByRole('button', { name: 'Sair da banda' }).click()
  const janela = page.getByRole('dialog', { name: 'Sair da banda' })
  await expect(janela.getByText('Quem vai ficar no seu lugar?')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Opções: Rafael Lima' }).click()
  await page.getByRole('menuitem', { name: 'Editar função e acessos' }).click()
  const editar = page.getByRole('dialog', { name: 'Rafael Lima' })
  await editar.getByRole('switch', { name: 'É gestor' }).click()
  await editar.getByRole('button', { name: 'Até uma data' }).click()
  await semFalhasDeAcessibilidade(page)
  await editar.getByRole('button', { name: 'Salvar' }).click()
  await expect(editar.getByText('Escolha até que dia vai o cargo.')).toBeVisible()
  await expect(editar.getByRole('button', { name: 'Transferir a banda' })).toBeVisible()
})

test('celular deitado pede para virar, por cima até das janelas', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular')
  await page.goto('/banda')
  await page.getByRole('button', { name: 'Editar banda' }).click()
  const aviso = page.getByRole('dialog', { name: 'Vire o celular' })
  await expect(aviso).toBeHidden()
  await page.setViewportSize({ width: 839, height: 412 })
  await expect(aviso).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(aviso).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await page.setViewportSize({ width: 412, height: 839 })
  await expect(aviso).toBeHidden()
  await expect(page.getByRole('dialog', { name: 'Editar banda' })).toBeVisible()
})

test.describe('quem cuida do app', () => {
  test.use({ serviceWorkers: 'block' })
  test('liga o modo de teste e abre a área de admin', async ({ page }) => {
    const pedidos: string[] = []
    let papel: string | null = null
    const conta = await (await page.request.get('/api/sessao')).json()
    await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, admin: true } }))
    await page.route('**/api/teste**', (rota) => {
      if (rota.request().method() !== 'GET') pedidos.push(rota.request().method())
      papel = { PUT: 'GESTOR', DELETE: null }[rota.request().method()] ?? (rota.request().method() === 'DELETE' ? null : papel)
      return rota.fulfill({ json: { papel, bandaId: null } })
    })
    await page.route('**/api/sessao/admin', (rota) => rota.fulfill({ json: { caminho: '/endereco-de-admin-somente-neste-computador' } }))
    await page.goto('/configuracoes')
    const modo = page.getByRole('group', { name: 'Modo de teste' })
    await expect(modo.getByRole('button', { name: 'Desligado' })).toHaveAttribute('aria-pressed', 'true')
    await modo.getByRole('button', { name: 'Gestor' }).click()
    await expect(modo.getByRole('button', { name: 'Gestor' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Recomeçar' })).toBeVisible()
    await semFalhasDeAcessibilidade(page)
    await modo.getByRole('button', { name: 'Desligado' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Desligar' }).click()
    await expect(modo.getByRole('button', { name: 'Desligado' })).toHaveAttribute('aria-pressed', 'true')
    expect(pedidos).toEqual(['PUT', 'DELETE'])
    if (page.viewportSize()!.width < 768) await page.getByRole('button', { name: 'Mais' }).click()
    await page.getByRole('button', { name: 'Administração' }).click()
    await expect(page).toHaveURL(/endereco-de-admin/)
  })
})

test.describe('feedback', () => {
  test.use({ serviceWorkers: 'block' })
  test('convida no Início, pede a nota, agradece e depois avisa do limite', async ({ page }) => {
    let situacao = { convida: true, restam: 1 }
    const enviados: unknown[] = []
    await page.route('**/api/feedback', (rota) => {
      if (rota.request().method() === 'GET') return rota.fulfill({ json: situacao })
      enviados.push(rota.request().postDataJSON())
      situacao = { convida: false, restam: 0 }
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/painel')
    await page.getByRole('button', { name: 'Avaliar', exact: true }).click()
    const janela = page.getByRole('dialog', { name: 'Avaliar o app' })
    await janela.getByRole('button', { name: 'Enviar' }).click()
    await expect(janela.getByRole('alert')).toBeVisible()
    expect(enviados).toEqual([])
    await expect(janela.getByRole('radio')).toHaveCount(5)
    await janela.getByRole('radio', { name: '4 de 5, muito bom' }).click()
    await janela.getByLabel('O que você achou? (opcional)').fill('Gostei da agenda')
    await semFalhasDeAcessibilidade(page)
    await janela.getByRole('button', { name: 'Enviar' }).click()
    await expect(janela.getByText('Recebemos o seu feedback.')).toBeVisible()
    expect(enviados).toEqual([{ nota: 4, texto: 'Gostei da agenda' }])
    await janela.getByRole('button', { name: 'Fechar' }).last().click()
    await expect(page.getByText('O que você está achando do app?')).toBeHidden()

    await page.goto('/configuracoes')
    await page.getByRole('button', { name: 'Avaliar o app' }).click()
    await expect(janela.getByText('Você atingiu o limite de feedbacks hoje.')).toBeVisible()
    await semFalhasDeAcessibilidade(page)
  })

  test('"Agora não" tira o convite do Início', async ({ page }) => {
    let convida = true
    await page.route('**/api/feedback', (rota) => rota.fulfill({ json: { convida, restam: 2 } }))
    await page.route('**/api/feedback/depois', (rota) => {
      convida = false
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/painel')
    await semFalhasDeAcessibilidade(page)
    await page.getByRole('button', { name: 'Agora não' }).click()
    await expect(page.getByText('O que você está achando do app?')).toBeHidden()
    expect(convida).toBe(false)
  })
})

test.describe('botões dos e-mails', () => {
  test.use({ serviceWorkers: 'block' })
  test('resposta do e-mail só vale depois de confirmar', async ({ page }) => {
    const respostas: string[] = []
    await page.route('**/api/eventos/*/presenca', (rota) => {
      respostas.push(rota.request().postData()!)
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/agenda')
    await mostraFestival(page)
    const show = await page.getByRole('link', { name: 'Festival de Verão', exact: true }).getAttribute('href')
    await page.goto(`${show}?resposta=NAO_VOU`)
    const janela = page.getByRole('dialog', { name: 'Você não vai?' })
    await expect(janela.getByText(/^Festival de Verão\. /)).toBeVisible()
    expect(respostas).toEqual([])
    await semFalhasDeAcessibilidade(page)
    await janela.getByRole('button', { name: 'Confirmar' }).click()
    await expect(janela).toBeHidden()
    await expect(page).toHaveURL(new RegExp(`${show}$`))
    expect(respostas).toEqual(['{"resposta":"NAO_VOU"}'])
    await page.goto(`${show}?resposta=OUTRA`)
    await expect(page.getByRole('heading', { name: 'Setlist' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('rodapé do e-mail abre a escolha, e quem não entrou volta para ela depois do login', async ({ page, context }) => {
    await page.goto('/configuracoes?emails')
    const lembrete = page.getByRole('switch', { name: 'Lembrete da véspera' })
    await expect(lembrete).toHaveAttribute('aria-checked', 'true')
    await expect(lembrete).toBeInViewport()
    await semFalhasDeAcessibilidade(page)

    const conta = await (await page.request.get('/api/sessao')).json()
    await context.clearCookies()
    await page.goto('/configuracoes?emails')
    await expect(page).toHaveURL(/entrar$/)
    await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
    await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
    await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, demonstracao: false } }))
    await page.getByLabel('E-mail').fill('ana@exemplo.invalid')
    await page.getByLabel('Senha', { exact: true }).fill('senha-de-teste')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(lembrete).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('volta'))).toBeNull()
  })
})

test('nenhuma tela ou janela anda para o lado no celular e no iPad', async ({ page }, info) => {
  test.setTimeout(120_000)
  // Compara com a largura pedida: no celular simulado, a medida da janela cresce junto com o que vaza
  const cabe = async (largura: number, onde: string) => {
    const larguras = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('dialog[open]')].map((e) => e.scrollWidth))
    expect(Math.max(...larguras), `${onde} em ${largura}`).toBeLessThanOrEqual(largura)
  }
  for (const largura of info.project.name === 'celular' ? [320, 390] : [820]) {
    await page.setViewportSize({ width: largura, height: 800 })
    for (const caminho of ['/', '/sobre', '/termos', '/painel', '/agenda', '/repertorio', '/caixa', '/banda', '/historico', '/vagas', '/perfil', '/configuracoes', '/caixa?novo=1', '/repertorio?novo=1', '/agenda?novo=1']) {
      await page.goto(caminho)
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForLoadState('networkidle')
      await cabe(largura, caminho)
    }
    await page.goto('/agenda')
    await mostraFestival(page)
    await page.getByRole('link', { name: 'Festival de Verão', exact: true }).click()
    await page.getByRole('button', { name: 'Escolher músicas' }).click()
    await expect(page.getByRole('dialog').getByRole('checkbox').first()).toBeVisible()
    await cabe(largura, 'Escolher músicas')
    await page.goto('/vagas')
    await page.getByRole('button', { name: 'Publicar vaga' }).first().click()
    await cabe(largura, 'Publicar vaga')
  }
})

test.describe('sem banda', () => {
  test.use({ serviceWorkers: 'block' })
  test('músico sem banda acha por onde começar', async ({ page }) => {
    const conta = await (await page.request.get('/api/sessao')).json()
    await page.route('**/api/**', (rota) => rota.fulfill({ json: [] }))
    await page.route('**/api/avisos', (rota) => rota.fulfill({ json: { naoLidos: 0, avisos: [] } }))
    await page.route('**/api/painel', (rota) => rota.fulfill({ json: { banda: null, candidaturas: 0 } }))
    await page.route('**/api/sessao', (rota) => rota.fulfill({ json: { ...conta, tipoUsuario: 'MUSICO', demonstracao: false } }))
    await page.goto('/painel')
    await expect(page.getByRole('link', { name: /^Procurar uma banda/ })).toHaveAttribute('href', '/vagas')
    await semFalhasDeAcessibilidade(page)
    await page.getByRole('button', { name: /^Criar minha banda/ }).click()
    await expect(page.getByRole('dialog', { name: 'Criar minha banda' }).getByLabel('Nome da banda')).toBeVisible()
    // Endereço antigo ou favorito também mostra o caminho
    for (const caminho of ['/repertorio', '/caixa', '/negociacoes']) {
      await page.goto(caminho)
      await expect(page.getByRole('link', { name: /^Procurar uma banda/ })).toBeVisible()
    }
  })

  test('compromisso de outra banda e link vencido dizem o que houve', async ({ page, context }) => {
    await page.goto('/agenda/abc')
    await expect(page.getByText('Este compromisso não existe mais ou é de outra banda.')).toBeVisible()
    await context.clearCookies()
    await page.goto('/verificar#token=vencido')
    await page.getByRole('button', { name: 'Confirmar e-mail' }).click()
    await expect(page.getByRole('heading', { name: 'Este link não é mais válido' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar')
    // Sem o código do e-mail, não deixa digitar a senha à toa
    await page.goto('/redefinir')
    await expect(page.getByRole('heading', { name: 'Este link não é mais válido' })).toBeVisible()
    await expect(page.getByLabel('Nova senha')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Pedir outro link' })).toHaveAttribute('href', '/esqueci')
    await semFalhasDeAcessibilidade(page)
    await page.goto('/c/convite-que-nao-existe-mais')
    await expect(page.getByRole('heading', { name: 'Este convite não é mais válido' })).toBeVisible()
    await expect(page.getByText('Erro 404')).toHaveCount(0)
    await semFalhasDeAcessibilidade(page)
  })
})

test('agenda repete nos dias escolhidos, com os horários do show', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-10T12:00:00-03:00'))
  const enviados: { datas?: string[]; chegada: string | null }[] = []
  await page.route('**/api/eventos/banda/*', (rota) => {
    enviados.push(rota.request().postDataJSON())
    return rota.fulfill({ status: 201 })
  }, { times: 1 })
  await page.goto('/agenda?novo=1')
  const janela = page.getByRole('dialog', { name: 'Novo compromisso' })
  await janela.getByRole('button', { name: 'Show', exact: true }).click()
  await janela.getByRole('button', { name: 'Chegada: Opcional' }).click()
  const hora = page.getByRole('dialog', { name: 'Chegada' })
  await hora.getByRole('button', { name: '17', exact: true }).click()
  await hora.getByRole('button', { name: 'Pronto' }).click()
  // Escolheu a hora e depois o minuto: fecha sozinho
  await janela.getByRole('button', { name: 'Passagem de som: Opcional' }).click()
  const passagem = page.getByRole('dialog', { name: 'Passagem de som' })
  await passagem.getByRole('button', { name: '19', exact: true }).click()
  await passagem.getByRole('button', { name: '30', exact: true }).last().click()
  await expect(passagem).toBeHidden()
  await expect(janela.getByRole('button', { name: 'Passagem de som: 19:30' })).toBeVisible()
  await janela.getByRole('button', { name: 'Mais opções' }).click()
  await escolhe(page, 'Repete', 'Todo mês')
  await escolhe(page, 'Quando', 'Todo mês, na segunda quarta')
  await expect(janela.getByRole('status')).toHaveText('Todo mês, na segunda quarta até 11 de maio, 3 datas.')
  // A série vai até um ano: depois disso, o calendário não deixa escolher
  await janela.getByRole('button', { name: /^Até quando: / }).click()
  const ate = page.getByRole('dialog', { name: 'Até quando' })
  for (let i = 0; i < 9; i++) await ate.getByRole('button', { name: 'Próximo mês' }).click()
  await expect(ate.getByRole('button', { name: /11 de fevereiro/ })).toBeEnabled()
  await expect(ate.getByRole('button', { name: /12 de fevereiro/ })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(ate).toBeHidden()
  await escolhe(page, 'Repete', 'Personalizar')
  await janela.getByRole('button', { name: 'quarta-feira' }).click()
  await expect(janela.getByRole('status')).toContainText('Nenhuma data')
  await janela.getByRole('button', { name: 'terça-feira' }).click()
  await janela.getByRole('button', { name: 'quinta-feira' }).click()
  await escolhe(page, 'Frequência', 'A cada 2 semanas')
  await expect(janela.getByRole('status')).toHaveText('A cada 2 semanas, na terça e quinta até 11 de maio, 13 datas.')
  await expect(janela.getByText('A banda sempre recebe o aviso no app.')).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await janela.getByRole('button', { name: 'Salvar' }).click()
  await expect(janela).toBeHidden()
  expect(enviados[0].datas!.slice(0, 3)).toEqual(['2027-02-11', '2027-02-23', '2027-02-25'])
  expect(enviados[0].chegada).toBe('17:00')
})

test('agenda troca entre mês e lista e anda pelos meses', async ({ page }, info) => {
  await page.goto('/agenda')
  await mostraFestival(page)
  if (info.project.name === 'computador') {
    // Arrastar para outro dia abre a edição já na data nova
    const livre = page.getByRole('button', { name: /^[^,]+, \d+ de [^,]+$/ }).first()
    const dia = (await livre.getAttribute('aria-label'))!.match(/\d+/)![0].padStart(2, '0')
    await page.getByRole('link', { name: /^21:00 Festival de Verão/ }).dragTo(livre)
    await expect(page.getByRole('dialog', { name: 'Editar' }).getByRole('button', { name: new RegExp(`^Dia: ${dia}/`) })).toBeVisible()
    await page.keyboard.press('Escape')
  }
  await page.getByRole('button', { name: 'Mês anterior' }).click()
  await expect(page.getByRole('heading', { name: 'Compromissos do mês' })).toBeVisible()
  await page.getByRole('button', { name: 'Hoje', exact: true }).click()
  await page.getByRole('button', { name: 'Lista' }).click()
  await expect(page.getByRole('button', { name: 'Mês anterior' })).toBeHidden()
  await page.reload()
  await mostraFestival(page)
  await expect(page.getByRole('button', { name: 'Mês anterior' })).toBeHidden()
  await semFalhasDeAcessibilidade(page)
  await page.getByRole('button', { name: 'Sincronizar com o Google Agenda' }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: /calendário|endereço/ }).first()).toBeVisible()
})

test('janela pergunta antes de perder o que foi escrito, e o voltar só fecha a janela', async ({ page }) => {
  await page.goto('/painel')
  await page.getByRole('link', { name: 'Marcar ensaio' }).click()
  const janela = page.getByRole('dialog', { name: 'Novo compromisso' })
  const pergunta = page.getByRole('dialog', { name: 'Descartar o que você escreveu?' })
  await janela.getByLabel('Local (opcional)').fill('Sala nova')
  await page.keyboard.press('Escape')
  await expect(pergunta).toBeVisible()
  await semFalhasDeAcessibilidade(page)
  await pergunta.getByRole('button', { name: 'Continuar escrevendo' }).click()
  await expect(janela.getByLabel('Local (opcional)')).toHaveValue('Sala nova')
  await page.goBack()
  await expect(pergunta).toBeVisible()
  await expect(page).toHaveURL(/agenda/)
  await pergunta.getByRole('button', { name: 'Descartar' }).click()
  await expect(janela).toBeHidden()

  // Sem nada escrito, fecha direto, e o voltar seguinte sai da tela
  await page.getByRole('button', { name: 'Novo compromisso' }).click()
  await expect(janela).toBeVisible()
  await page.goBack()
  await expect(janela).toBeHidden()
  await expect(page).toHaveURL(/agenda/)
  await page.goBack()
  await expect(page).toHaveURL(/painel/)
})

test.describe('com respostas de mentira', () => {
  test.use({ serviceWorkers: 'block' })

  test('sessão que acabou explica no login e volta para a mesma tela', async ({ page }) => {
    await page.goto('/repertorio')
    await expect(page.getByRole('heading', { name: 'Repertório da banda' })).toBeVisible()
    await page.route('**/api/**', (rota) => rota.fulfill({ status: 401, json: { status: 401, message: 'Sua sessão expirou.' } }))
    await page.getByRole('link', { name: 'Agenda' }).filter({ visible: true }).click()
    await expect(page).toHaveURL(/entrar$/)
    await expect(page.getByText('Sua sessão terminou. Entre de novo para continuar.')).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('volta'))).toBe('/agenda')
  })

  test('erro do servidor ao abrir não derruba a conta', async ({ page }) => {
    await page.goto('/agenda')
    await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible()
    await page.route('**/api/sessao', (rota) => rota.fulfill({ status: 500, json: {} }), { times: 2 })
    await page.reload()
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
    await expect(page).toHaveURL(/agenda$/)
    await page.unroute('**/api/sessao')
    await page.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(page.getByRole('heading', { name: 'Agenda', exact: true })).toBeVisible()
  })

  test('a sessão acaba no meio do formulário e o texto volta depois de entrar', async ({ page }) => {
    const conta = await (await page.request.get('/api/sessao')).json()
    await page.goto('/caixa?novo=1')
    const janela = page.getByRole('dialog', { name: 'Novo lançamento' })
    await janela.getByLabel('Valor (R$)').fill('123456')
    await janela.getByLabel('Descrição (opcional)').fill('Aluguel do som')
    await janela.getByRole('button', { name: 'Equipamento' }).click()
    await page.route('**/api/financeiro/banda/*', (rota) => rota.fulfill({ status: 401, json: { status: 401, message: 'Sua sessão expirou.' } }), { times: 1 })
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(page).toHaveURL(/entrar$/)
    await page.getByLabel('E-mail').fill('ana@exemplo.invalid')
    // Errar a senha não perde o texto, nem faz a tela de entrar dizer que recuperou algo
    await page.route('**/api/sessao', (rota) => rota.fulfill({ status: 401, json: { status: 401, message: 'E-mail ou senha inválidos.' } }))
    await page.getByLabel('Senha', { exact: true }).fill('uma-senha-errada')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page.getByText('E-mail ou senha inválidos.')).toBeVisible()
    await page.getByRole('link', { name: 'Esqueceu a senha?' }).click()
    await expect(page).toHaveURL(/esqueci$/)
    await page.goBack()
    await expect(page.getByLabel('Senha', { exact: true })).toBeVisible()
    await expect(page.getByText('Recuperamos o texto')).toBeHidden()
    await page.unroute('**/api/sessao')
    await page.route('**/api/sessao', (rota) => rota.fulfill({ json: conta }))
    await page.getByLabel('E-mail').fill('ana@exemplo.invalid')
    await page.getByLabel('Senha', { exact: true }).fill('uma-senha-boa')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/caixa$/)
    await page.getByRole('button', { name: 'Novo lançamento' }).click()
    await expect(janela.getByText('Recuperamos o texto')).toBeVisible()
    await expect(janela.getByLabel('Valor (R$)')).toHaveValue('1.234,56')
    await expect(janela.getByLabel('Descrição (opcional)')).toHaveValue('Aluguel do som')
    await semFalhasDeAcessibilidade(page)
  })

  test('a mesma música volta no bis', async ({ page }) => {
    const enviados: number[][] = []
    await page.route('**/api/eventos/*/setlist', (rota) => {
      if (rota.request().method() !== 'PUT') return rota.fallback()
      enviados.push(rota.request().postDataJSON().musicas)
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/agenda')
    await mostraFestival(page)
    await page.getByRole('link', { name: 'Festival de Verão', exact: true }).click()
    await page.getByRole('button', { name: 'Escolher músicas' }).click()
    const janela = page.getByRole('dialog', { name: 'Escolher músicas' })
    await janela.getByRole('button', { name: 'Repetir: Welcome to the Jungle' }).click()
    await expect(janela.getByText('2x')).toBeVisible()
    await semFalhasDeAcessibilidade(page)
    await janela.getByRole('button', { name: 'Pronto' }).click()
    await expect(page.getByRole('button', { name: /^Mover Welcome to the Jungle, [16] \/ 6$/ })).toHaveCount(2)
    // Tirar o bis não tira a abertura
    await page.getByRole('button', { name: 'Remover do setlist: Welcome to the Jungle' }).last().click()
    await expect(page.getByRole('button', { name: 'Mover Welcome to the Jungle, 1 / 5' })).toBeVisible()
    await expect.poll(() => enviados.length).toBe(2)
    expect(enviados[0]).toHaveLength(6)
    expect(enviados[0][5]).toBe(enviados[0][0])
    expect(enviados[1]).toEqual(enviados[0].slice(0, 5))
  })

  test('recebido entra no dia em que o dinheiro chegou', async ({ page }) => {
    let enviado: { status?: string; dataTransacao?: string } = {}
    await page.route(/\/api\/financeiro\/\d+$/, (rota) => {
      enviado = rota.request().postDataJSON()
      return rota.fulfill({ status: 200, json: {} })
    })
    await page.goto('/caixa?pendentes')
    await page.getByRole('button', { name: /^Já recebi: / }).first().click()
    const janela = page.getByRole('dialog', { name: 'Já recebi' })
    await expect(janela.getByRole('button', { name: /^Quando recebeu: \d\d\/\d\d\/\d{4}$/ })).toBeVisible()
    await semFalhasDeAcessibilidade(page)
    await janela.getByRole('button', { name: 'Salvar' }).click()
    await expect(janela).toBeHidden()
    expect(enviado).toEqual({ status: 'PAGO', dataTransacao: new Date().toLocaleDateString('sv', { timeZone: 'America/Sao_Paulo' }) })
  })

  test('setlist copia de outro show e vai em texto', async ({ page, context }, info) => {
    const enviados: string[] = []
    await page.route('**/api/eventos/*/setlist', (rota) => {
      if (rota.request().method() !== 'PUT') return rota.fallback()
      enviados.push(rota.request().postData()!)
      return rota.fulfill({ status: 200 })
    })
    await page.goto('/agenda')
    await mostraFestival(page)
    const show = await page.getByRole('link', { name: 'Festival de Verão', exact: true }).getAttribute('href')
    const outro = await page.getByRole('link', { name: 'Ensaio', exact: true }).first().getAttribute('href')
    await page.goto(show!)
    if (info.project.name === 'computador') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      const mais = page.getByRole('main').getByRole('button', { name: 'Mais', exact: true })
      await mais.click()
      await page.getByRole('menuitem', { name: 'Copiar texto' }).click()
      await expect(page.getByRole('button', { name: 'Copiado' })).toBeVisible()
      expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Festival de Verão, .+\r?\n\r?\n1\. Welcome to the Jungle · /)
      await expect(mais).toBeVisible()
      await mais.click()
      const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Baixar em PDF' }).click()])
      expect(pdf.suggestedFilename()).toMatch(/^Setlist - Festival de Verão - .+\.pdf$/)
    }
    await page.goto(outro!)
    await expect(page.getByText('Nenhuma música escolhida ainda.')).toBeVisible()
    await page.getByRole('main').getByRole('button', { name: 'Mais', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Copiar de outro show' }).click()
    const janela = page.getByRole('dialog', { name: 'Copiar de outro show' })
    await janela.getByRole('button', { name: /Festival de Verão.*5 músicas/ }).click()
    await expect(janela).toBeHidden()
    await expect(page.getByRole('button', { name: /^Welcome to the Jungle/ })).toBeVisible()
    await expect.poll(() => enviados.length).toBe(1)
    expect(JSON.parse(enviados[0]).musicas).toHaveLength(5)
    await semFalhasDeAcessibilidade(page)
  })

  test('músico vê os próximos compromissos e o próprio cachê no início', async ({ page }) => {
    const [bandas, painel] = await Promise.all(['/api/bandas', '/api/painel'].map(async (c) => (await page.request.get(c)).json()))
    await page.route('**/api/bandas', (rota) => rota.fulfill({ json: bandas.map((b: object) => ({ ...b, gestor: false, dono: false, funcao: 'Guitarra', modulos: [] })) }))
    await page.route('**/api/painel**', (rota) => rota.fulfill({ json: { ...painel, caixa: null, repertorio: null, candidaturas: null, aReceber: null, semSetlist: null, meuCache: { aReceber: 400, recebido: 1250.5 } } }))
    await page.goto('/painel')
    await expect(page.getByRole('heading', { name: 'Meus cachês' })).toBeVisible()
    await expect(page.getByText('R$ 1.250,50')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: /Você vai|Responder|Talvez/ })).toHaveCount(painel.depois.length)
    expect(painel.depois).toHaveLength(3)
    // O olhinho esconde os valores e lembra da escolha
    await page.getByRole('button', { name: 'Esconder os valores' }).click()
    await expect(page.getByText('R$ 1.250,50')).toBeHidden()
    await page.reload()
    await expect(page.getByText('••••').first()).toBeVisible()
    await semFalhasDeAcessibilidade(page)
  })
})

test('privacidade e termos abrem por seção e mostram quem vê o quê', async ({ page }) => {
  await page.goto('/privacidade')
  const agenda = page.locator('dl > div').filter({ hasText: 'Agenda da banda' })
  await expect(agenda).toBeHidden()
  await page.getByRole('link', { name: /Quem pode ver/ }).click()
  await expect(agenda).toContainText('Só os shows públicos')
  await page.getByRole('button', { name: 'Minha banda' }).click()
  await expect(agenda).toContainText('Sim')
  await page.getByRole('button', { name: 'Abrir tudo' }).click()
  await expect(page.locator('details[open]')).toHaveCount(7)
  await semFalhasDeAcessibilidade(page)
  await page.goto('/termos')
  await expect(page.getByRole('link', { name: 'Discordou? Fale com a gente' })).toHaveAttribute('href', /^mailto:contato@.*subject=/)
  await page.getByRole('button', { name: 'Abrir tudo' }).click()
  await expect(page.locator('details[open]')).toHaveCount(10)
  await semFalhasDeAcessibilidade(page)
})

test.describe('com animação', () => {
  test.use({ storageState: { cookies: [], origins: [] }, reducedMotion: 'no-preference' })
  test('texto que entra ao rolar nunca perde o contraste', async ({ page }) => {
    for (const caminho of ['/', '/sobre']) {
      await page.goto(caminho)
      // As entradas do topo duram menos de dois segundos
      await page.waitForTimeout(2000)
      await semFalhasDeAcessibilidade(page)
      await page.mouse.wheel(0, 500)
      await page.waitForTimeout(500)
      await semFalhasDeAcessibilidade(page)
    }
  })
  test('visitante não baixa o código do app', async ({ page }) => {
    const baixados: string[] = []
    page.on('request', (r) => baixados.push(r.url()))
    await page.goto('/', { waitUntil: 'networkidle' })
    expect(baixados.filter((url) => url.includes('/assets/telas-'))).toEqual([])
    await page.goto('/entrar')
    await expect(page.locator('h1')).toBeVisible()
  })
})

test('celular junta as ações em um menu e abre o lançamento no toque', async ({ page }, info) => {
  const celular = info.project.name === 'celular'
  await page.goto('/agenda')
  await page.getByRole('link', { name: 'Festival de Verão', exact: true }).click()
  if (celular) {
    await page.getByRole('button', { name: 'Opções: Festival de Verão' }).click()
    await semFalhasDeAcessibilidade(page)
    await page.getByRole('menuitem', { name: 'Editar' }).click()
  } else await page.getByRole('button', { name: 'Editar: Festival de Verão' }).click()
  await expect(page.getByRole('dialog', { name: 'Editar' }).getByLabel('Nome (opcional)')).toHaveValue('Festival de Verão')

  await page.goto('/caixa')
  await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Entradas e saídas' }) }).getByRole('button').nth(1).click()
  await page.getByRole('button', { name: 'Editar: Aluguel do estúdio' }).first().click()
  const janela = page.getByRole('dialog', { name: 'Editar' })
  await expect(janela.getByLabel('Descrição (opcional)')).toHaveValue('Aluguel do estúdio')
  await semFalhasDeAcessibilidade(page)
  // Com mouse, o cursor já está no valor
  if (!celular) return expect(janela.getByLabel(/^Valor/)).toBeFocused()
  await expect(janela.getByRole('button', { name: /omprovante/ })).toBeVisible()
  await janela.getByRole('button', { name: 'Excluir' }).click()
  await expect(page.getByRole('dialog', { name: 'Excluir o lançamento?' })).toBeVisible()
})

test('teclado pula o menu e vai direto ao conteúdo', async ({ page }) => {
  await page.goto('/repertorio')
  await expect(page.getByRole('heading', { name: 'Repertório da banda' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Pular para o conteúdo' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.querySelector('main')!.contains(document.activeElement))).toBe(true)
})
