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
  ['00:00:00', 200, 0], ['04:00:00', 200, 0], ['10:59:59', 200, 0],
  ['11:00:00', 200, 1], ['11:15:00', 200, 1], ['20:59:59', 200, 1],
  ['21:00:00', 200, 0], ['23:59:59', 200, 0],
]) test(`${hora} com o site no ar`, async () => assert.deepEqual(await checa(hora, responde(200)), [status, toques]))

for (const [hora, status, toques] of [
  ['10:59:59', 200, 0], ['11:00:00', 200, 1], ['11:14:59', 200, 1],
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

for (const [cf, uf] of [[{ country: 'BR', regionCode: 'SC' }, 'SC'], [{ country: 'PT', regionCode: '11' }, null], [{ country: 'BR' }, null], [undefined, null]])
  test(`região ${JSON.stringify(cf)} responde sem acordar o servidor`, async () => {
    const pedidos = mock.method(globalThis, 'fetch', dormindo)
    const pedido = Object.assign(new Request('https://exemplo.test/regiao'), { cf })
    assert.deepEqual(await (await worker.fetch(pedido, {}, {})).json(), { uf })
    assert.equal(pedidos.mock.callCount(), 0)
  })
