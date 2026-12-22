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
  ['11:00:00', 200, 1], ['11:15:00', 200, 1], ['21:59:59', 200, 1],
  ['22:00:00', 200, 0], ['23:59:59', 200, 0],
]) test(`${hora} com o site no ar`, async () => assert.deepEqual(await checa(hora, responde(200)), [status, toques]))

for (const [hora, status, toques] of [
  ['10:59:59', 200, 0], ['11:00:00', 200, 1], ['11:14:59', 200, 1],
  ['11:15:00', 503, 1], ['21:59:59', 503, 1], ['22:00:00', 200, 0],
]) test(`${hora} com o site fora do ar`, async () => assert.deepEqual(await checa(hora, caiu), [status, toques]))

for (const status of [301, 404, 500, 502])
  test(`site respondendo ${status} vira 503`, async () => assert.deepEqual(await checa('15:00:00', responde(status)), [503, 1]))

const abre = (site, opcoes) => {
  mock.method(globalThis, 'fetch', site)
  return worker.fetch(new Request('https://exemplo.test/agenda', opcoes), {}, {})
}
const dormindo = async () => new Response('tela do Render', { status: 503, headers: { 'x-render-routing': 'hibernate-pending-wake' } })

test('servidor dormindo mostra a tela de espera', async () => {
  const resposta = await abre(dormindo)
  assert.equal(resposta.status, 503)
  assert.match(await resposta.text(), /está iniciando/)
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
