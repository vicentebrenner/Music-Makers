/// <reference lib="webworker" />
import type { Aviso } from '../api/cliente'
import { data, destino, texto } from '../avisos/texto'
import { en } from '../preferencias/en'
import { pt } from '../preferencias/pt'

declare const self: ServiceWorkerGlobalScope

const SITE = 'site'
const DADOS = 'dados'
// Sem internet dá para ver a agenda, o repertório e o painel. O caixa nunca fica guardado no aparelho.
const GUARDA = [/^\/api\/sessao$/, /^\/api\/bandas$/, /^\/api\/painel/, /^\/api\/eventos\//, /^\/api\/musicas\/banda\/\d+$/, /^\/api\/avisos$/]

// Sinal ruim não pode prender a tela: passou disso, mostra o que já está no aparelho
const ESPERA_TELA = 3000
const ESPERA_DADOS = 5000
// Uma espera estourou: por um tempo, o resto da tela usa o guardado na hora, sem somar espera em cima de espera
const RUIM_POR = 15_000
let ruimAte = 0
// Quem acabou de mudar algo precisa ver a mudança, e não o que estava guardado antes
let mudou = 0
// Resposta atrasada de quem já saiu não pode voltar para o aparelho
let trocas = 0

self.addEventListener('install', () => void self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (url.origin !== location.origin) return
  // Entrar ou sair troca de pessoa: o que estava guardado não é mais de quem usa o aparelho
  if (url.pathname === '/api/sessao' && request.method !== 'GET') {
    trocas++
    e.respondWith(caches.delete(DADOS).then(() => fetch(request)))
  } else if (request.method !== 'GET') {
    // O app manda estes sozinho: a pessoa não mudou nada
    if (!/^\/api\/(conta\/acesso|push|erros)$/.test(url.pathname)) mudou = Date.now()
    return
  } else if (request.mode === 'navigate') {
    // Endereço de admin: nunca fica no aparelho nem vira a página guardada do app
    if (/^\/[\w-]{32,}$/.test(url.pathname)) return
    e.respondWith(primeiroRede(e, SITE, '/', ESPERA_TELA))
  } else if (url.pathname === '/preferencias.js') {
    // A página inteira espera por ele: usa o guardado na hora e atualiza por trás
    e.respondWith(primeiroRede(e, SITE, request, 0))
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(request).then((salvo) => salvo ?? primeiroRede(e, SITE)))
  } else if (GUARDA.some((r) => r.test(url.pathname))) {
    e.respondWith(primeiroRede(e, DADOS, request, Date.now() - mudou < 60_000 ? undefined : url.pathname === '/api/sessao' ? ESPERA_TELA : ESPERA_DADOS))
  }
})

async function primeiroRede(e: FetchEvent, cache: string, chave: string | Request = e.request, espera?: number) {
  const rede = daRede(e.request, cache, chave)
  if (espera === undefined) return rede
  // A resposta que chegar atrasada ainda atualiza o que está guardado
  e.waitUntil(rede.catch(() => {}))
  const comeco = Date.now()
  const antes = trocas
  let chegou = false
  void rede.then(() => (chegou = true), () => (chegou = true))
  const demorou = new Promise<void>((pronto) => setTimeout(pronto, Date.now() < ruimAte ? 0 : espera)).then(async () => {
    if (espera && !chegou) ruimAte = Date.now() + RUIM_POR
    const salvo = await caches.match(chave, { cacheName: cache })
    if (salvo && !chegou && cache === DADOS) e.waitUntil(entrega(e, rede, () => antes === trocas && mudou < comeco))
    return salvo
  })
  return Promise.race([rede, demorou.then((salvo) => salvo ?? rede)])
}

// A tela ficou com o guardado: avisa que falta o novo e o manda quando chegar, sem outro pedido
async function entrega(e: FetchEvent, rede: Promise<Response>, vale: () => boolean) {
  const { pathname, search } = new URL(e.request.url)
  const caminho = pathname.replace('/api', '') + search
  const aba = await self.clients.get(e.clientId)
  aba?.postMessage({ caminho, chegou: false })
  const dados = await rede.then((resposta) => (resposta.ok ? resposta.clone().json() : undefined)).catch(() => undefined)
  // Mudou algo ou trocou de pessoa no meio da espera: esta resposta já é velha
  aba?.postMessage({ caminho, chegou: true, dados: vale() ? dados : undefined })
}

async function daRede(request: Request, cache: string, chave: string | Request) {
  const antes = trocas
  try {
    const resposta = await fetch(request)
    // 503 é o Render acordando o servidor: melhor o app já guardado que a tela dele
    if (resposta.status === 503) throw resposta
    if (resposta.status === 204 && cache === DADOS) await caches.delete(DADOS)
    else if (resposta.ok && (cache === SITE || antes === trocas)) {
      if (chave === '/') await limpaVersaoAntiga(resposta.clone())
      await (await caches.open(cache)).put(chave, resposta.clone())
    }
    return resposta
  } catch (erro) {
    const salvo = await caches.match(chave, { cacheName: cache })
    if (salvo) return salvo
    if (erro instanceof Response) return erro
    throw erro
  }
}

// Quando sai versão nova, os arquivos da anterior deixam de ocupar o aparelho
async function limpaVersaoAntiga(nova: Response) {
  const html = await nova.text()
  const site = await caches.open(SITE)
  const velhos = (await site.keys()).map(({ url }) => url).filter((url) => url.includes('/assets/') && !html.includes(new URL(url).pathname))
  if (velhos.some((url) => url.includes('/assets/index-'))) for (const url of velhos) await site.delete(url)
}

self.addEventListener('push', (e) => {
  const { aviso, idioma } = e.data!.json() as { aviso: Aviso; idioma: 'pt-BR' | 'en' }
  const t = idioma === 'en' ? en : pt
  e.waitUntil(
    self.registration.showNotification('Music Makers', {
      body: [texto(aviso, t), data(aviso, t, idioma)].filter(Boolean).join('\n'),
      icon: '/icone-192.png',
      badge: '/insignia.png',
      tag: `aviso-${aviso.id}`,
      data: destino(aviso),
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL(e.notification.data as string, location.origin).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((abertas) => {
      const aba = abertas.find((c) => c.url.startsWith(location.origin))
      return aba ? aba.focus().then((c) => c.navigate(url)) : self.clients.openWindow(url)
    }),
  )
})
