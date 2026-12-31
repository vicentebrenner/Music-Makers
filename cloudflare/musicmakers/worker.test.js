// node --test cloudflare/musicmakers/worker.test.js
import assert from 'node:assert/strict'
import { afterEach, mock, test } from 'node:test'
import worker from './worker.js'

afterEach(() => mock.reset())

// hora em Brasília (UTC-3)
async function checa(hora, site, caminho = '/checagem-uptime') {
  mock.timers.enable({ apis: ['Date'], now: new Date(`2026-12-23T${hora}-03:00`) })
  const pedidos = mock.method(globalThis, 'fetch', site)
  const espera = []
  const resposta = await worker.fetch(new Request(`https://exemplo.test${caminho}`), {}, { waitUntil: (p) => espera.push(p) })
  await Promise.all(espera)
  mock.timers.reset()
  return [resposta.status, pedidos.mock.callCount()]
}
const responde = (status) => async () => new Response(null, { status })
const caiu = async () => { throw new TypeError('sem conexão') }

for (const [hora, status, toques] of [
  ['00:00:00', 200, 0], ['04:00:00', 200, 0], ['10:44:59', 200, 0], ['10:45:00', 200, 1], ['10:59:59', 200, 1],
  ['11:00:00', 200, 1], ['11:15:00', 200, 1], ['20:59:59', 200, 1],
  ['21:00:00', 200, 0], ['23:59:59', 200, 0],
]) test(`${hora} com o site no ar`, async () => assert.deepEqual(await checa(hora, responde(200)), [status, toques]))

for (const [hora, status, toques] of [
  ['10:44:59', 200, 0], ['10:45:00', 200, 1], ['11:00:00', 200, 1], ['11:14:59', 200, 1],
  ['11:15:00', 503, 1], ['20:59:59', 503, 1], ['21:00:00', 200, 0],
]) test(`${hora} com o site fora do ar`, async () => assert.deepEqual(await checa(hora, caiu), [status, toques]))

for (const status of [301, 404, 500, 502])
  test(`site respondendo ${status} vira 503`, async () => assert.deepEqual(await checa('15:00:00', responde(status)), [503, 1]))

const abre = async (site, opcoes, hora = '15:00:00', caminho = '/agenda') => {
  mock.timers.enable({ apis: ['Date'], now: new Date(`2026-12-23T${hora}-03:00`) })
  const pedidos = mock.method(globalThis, 'fetch', site)
  const resposta = await worker.fetch(new Request(`https://exemplo.test${caminho}`, opcoes), {}, {})
  mock.timers.reset()
  return Object.assign(resposta, { toques: pedidos.mock.callCount() })
}
const dormindo = async () => new Response('tela do Render', { status: 503, headers: { 'x-render-routing': 'hibernate-pending-wake' } })

test('servidor dormindo mostra a tela de espera', async () => {
  const resposta = await abre(dormindo)
  assert.equal(resposta.status, 503)
  assert.match(await resposta.text(), /preparando o palco/)
})
test('envio de dados nunca recebe a tela de espera', async () => {
  assert.equal(await (await abre(dormindo, { method: 'POST', body: '{}' })).text(), 'tela do Render')
})
test('resposta do site passa sem mudança, inclusive erro 503', async () => {
  for (const status of [200, 404, 503]) {
    const original = new Response('site', { status })
    assert.equal(await abre(async () => original), original)
  }
})

for (const [hora, toques] of [['10:59:59', 0], ['11:00:00', 1], ['20:59:59', 1], ['21:00:00', 0], ['03:00:00', 0]])
  test(`visita sem cookie às ${hora} ${toques ? 'chega' : 'não chega'} no Render`, async () => {
    const resposta = await abre(responde(200), {}, hora)
    assert.deepEqual([resposta.status, resposta.toques], [toques ? 200 : 503, toques])
    if (!toques) assert.equal(resposta.headers.get('X-Content-Type-Options'), 'nosniff')
  })
for (const Cookie of ['acordado=1', '__Host-sessao=exemplo', 'outro=2; acordado=1'])
  test(`de madrugada, ${Cookie} passa direto`, async () => assert.equal((await abre(responde(200), { headers: { Cookie } }, '03:00:00')).status, 200))
test('de madrugada, sem cookies no navegador, ?acordado passa', async () => assert.equal((await abre(responde(200), {}, '03:00:00', '/?acordado')).status, 200))
test('de madrugada, cookie de nome parecido não passa', async () =>
  assert.equal((await abre(responde(200), { headers: { Cookie: 'naoacordado=1' } }, '03:00:00')).toques, 0))
test('de madrugada, envio de robô não chega no Render', async () => assert.equal((await abre(responde(200), { method: 'POST', body: 'x' }, '03:00:00')).toques, 0))

const zap = { headers: { 'User-Agent': 'WhatsApp/2.23.20.0 A' } }
test('prévia do link à noite usa a cópia deixada de dia, sem o cookie de quem abriu', async () => {
  const guardadas = new Map()
  globalThis.caches = { default: { match: async (c) => guardadas.get(c)?.clone(), put: async (c, r) => void guardadas.set(c, r), delete: async (c) => guardadas.delete(c) } }
  const deDia = async (caminho, resposta) => {
    mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-23T15:00:00-03:00') })
    mock.method(globalThis, 'fetch', async () => resposta)
    const espera = []
    await worker.fetch(new Request(`https://exemplo.test${caminho}`), {}, { waitUntil: (p) => espera.push(p) })
    await Promise.all(espera)
    mock.timers.reset()
  }
  const pagina = () => new Response('<title>Banda X</title>', { headers: { 'Content-Type': 'text/html', 'Set-Cookie': 'sessao=segredo' } })
  await deDia('/b/x', pagina())
  assert.equal(guardadas.get('https://exemplo.test/b/x').headers.get('Cache-Control'), 'public, max-age=43200')
  await deDia('/c/convite-secreto', pagina())
  assert.deepEqual([...guardadas.keys()], ['https://exemplo.test/b/x'])
  const noite = await abre(responde(200), zap, '23:00:00', '/b/x?origem=1')
  assert.deepEqual([noite.status, noite.toques, noite.headers.get('Set-Cookie')], [200, 0, null])
  assert.match(await noite.text(), /Banda X/)
  // Quem não é robô de prévia continua na tela de espera
  assert.equal((await abre(responde(200), {}, '23:00:00', '/b/x')).status, 503)
  // A página que saiu do ar sai da cópia, e o robô recebe a prévia geral
  await deDia('/b/x', new Response(null, { status: 404 }))
  for (const caminho of ['/b/x', '/c/convite-secreto', '/']) {
    const geral = await abre(responde(200), zap, '23:00:00', caminho)
    assert.deepEqual([geral.status, geral.toques], [200, 0])
    assert.match(await geral.text(), /og:image" content="https:\/\/musicmakers\.vicentebrenner\.com\/compartilhar\.jpg"/)
  }
  assert.equal((await abre(responde(200), zap, '23:00:00', '/api/publico/fotos/a.jpg')).status, 302)
  delete globalThis.caches
})

for (const [cf, uf] of [[{ country: 'BR', regionCode: 'SC' }, 'SC'], [{ country: 'PT', regionCode: '11' }, null], [{ country: 'BR' }, null], [undefined, null]])
  test(`região ${JSON.stringify(cf)} responde sem acordar o servidor`, async () => {
    const pedidos = mock.method(globalThis, 'fetch', dormindo)
    const pedido = Object.assign(new Request('https://exemplo.test/regiao'), { cf })
    assert.deepEqual(await (await worker.fetch(pedido, {}, {})).json(), { uf })
    assert.equal(pedidos.mock.callCount(), 0)
  })
