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

self.addEventListener('install', () => void self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (url.origin !== location.origin) return
  // Entrar ou sair troca de pessoa: o que estava guardado não é mais de quem usa o aparelho
  if (url.pathname === '/api/sessao' && request.method !== 'GET') {
    e.respondWith(caches.delete(DADOS).then(() => fetch(request)))
  } else if (request.method !== 'GET') {
    return
  } else if (request.mode === 'navigate') {
    // Endereço de admin: nunca fica no aparelho nem vira a página guardada do app
    if (/^\/[\w-]{32,}$/.test(url.pathname)) return
    e.respondWith(primeiroRede(request, SITE, '/'))
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(request).then((salvo) => salvo ?? primeiroRede(request, SITE)))
  } else if (GUARDA.some((r) => r.test(url.pathname))) {
    e.respondWith(primeiroRede(request, DADOS))
  }
})

async function primeiroRede(request: Request, cache: string, chave: string | Request = request) {
  try {
    const resposta = await fetch(request)
    // 503 é o Render acordando o servidor: melhor o app já guardado que a tela dele
    if (resposta.status === 503) throw resposta
    if (resposta.status === 204 && cache === DADOS) await caches.delete(DADOS)
    else if (resposta.ok) {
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
