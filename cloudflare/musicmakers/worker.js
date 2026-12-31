import aguarde from './aguarde.js'

// Um monitor externo chama /checagem-uptime a cada 10 min. No horário abaixo (Brasília), a checagem
// mantém o Render acordado, e começa um pouco antes para ele já estar de pé quando o site abre. Fora dele responde 200 sem tocar no Render, que dorme após 15 min.
const ABRE = 11
const FECHA = 21
const ACORDA_ANTES_MIN = 15
const SITE = 'https://musicmakers.vicentebrenner.com/'

// O servidor leva cerca de 1 min para acordar. Nos primeiros minutos a falha não conta
const AQUECIMENTO_MIN = 15

const relogio = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })

function agora() {
  const { hour, minute } = Object.fromEntries(relogio.formatToParts(new Date()).map((p) => [p.type, Number(p.value)]))
  return { hour, minute, aberto: hour >= ABRE && hour < FECHA }
}

async function noAr() {
  try {
    const resposta = await fetch(SITE, { method: 'HEAD', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(25_000) })
    return resposta.status === 200
  } catch {
    return false
  }
}

const responde = (status, texto) => new Response(texto, { status, headers: { 'Cache-Control': 'no-store' } })

async function checagem(contexto) {
  const { hour, minute, aberto } = agora()
  const desdeAbrir = (hour - ABRE) * 60 + minute
  if (!aberto && (desdeAbrir < -ACORDA_ANTES_MIN || desdeAbrir >= 0)) return responde(200, 'fora do horario')

  if (desdeAbrir < AQUECIMENTO_MIN) {
    contexto.waitUntil(noAr())
    return responde(200, 'acordando')
  }
  return (await noAr()) ? responde(200, 'no ar') : responde(503, 'fora do ar')
}

const cabecalhosDaEspera = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Retry-After': '60',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000 ; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}
// À noite o Render dorme, e o WhatsApp não espera ele acordar para montar a prévia do link. Quem abre a página
// de dia deixa uma cópia aqui, só para esses robôs. O link de convite nunca é guardado
const ROBO = /WhatsApp|facebookexternalhit|Twitterbot|TelegramBot|Slackbot|Discordbot|LinkedInBot|SkypeUriPreview/i
const GUARDA = /^\/((b|v|m)\/[^/]+|api\/publico\/fotos\/[^/]+)$/
// Cobre quase toda a noite. Página desligada pelo dono some da prévia no dia seguinte
const DOZE_HORAS = 43_200
const CAPA = `${SITE}compartilhar.jpg`
const semNada = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Music Makers</title>
<meta property="og:site_name" content="Music Makers"><meta property="og:title" content="Music Makers">
<meta property="og:description" content="Agenda, finanças, repertório e novos músicos da sua banda em um só app.">
<meta property="og:image" content="${CAPA}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"></head><body></body></html>`

async function guarda(url, resposta) {
  const chave = url.origin + url.pathname
  if (resposta.status === 404) return caches.default.delete(chave)
  // Só o corpo e o tipo: a resposta original pode levar o cookie de quem abriu
  if (resposta.status === 200) return caches.default.put(chave, new Response(resposta.body, { headers: { 'Content-Type': resposta.headers.get('Content-Type') ?? 'text/html', 'Cache-Control': `public, max-age=${DOZE_HORAS}` } }))
}

async function previa(url) {
  const salva = GUARDA.test(url.pathname) && (await caches.default.match(url.origin + url.pathname))
  if (!salva && url.pathname.startsWith('/api/')) return Response.redirect(CAPA, 302)
  return new Response(salva ? salva.body : semNada, { headers: { ...cabecalhosDaEspera, 'Content-Type': salva ? salva.headers.get('Content-Type') : 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } })
}

const espera = () => new Response(aguarde, { status: 503, headers: cabecalhosDaEspera })

// Fora do horário, quem acorda o Render é a tela de espera, pelo JavaScript dela, que robô não roda.
// Passa direto quem já esperou (acordado) ou tem conta aberta (sessao)
const ehPessoa = (pedido, url) => url.searchParams.has('acordado') || /(^|; )(acordado|__Host-sessao)=/.test(pedido.headers.get('Cookie') ?? '')

export default {
  async fetch(pedido, env, contexto) {
    const url = new URL(pedido.url)
    if (url.pathname === '/checagem-uptime') return checagem(contexto)
    // O estado aproximado de quem visita escolhe o mapa da página inicial. Nada fica guardado
    if (url.pathname === '/regiao') return Response.json({ uf: pedido.cf?.country === 'BR' ? (pedido.cf.regionCode ?? null) : null }, { headers: { 'Cache-Control': 'no-store' } })
    if (!agora().aberto && !ehPessoa(pedido, url)) return pedido.method === 'GET' && ROBO.test(pedido.headers.get('User-Agent') ?? '') ? previa(url) : espera()

    const resposta = await fetch(pedido)
    if (pedido.method === 'GET' && GUARDA.test(url.pathname)) contexto.waitUntil(guarda(url, resposta.clone()))
    // Com o servidor dormindo, o Render manda uma tela dele para o navegador. A nossa entra no lugar.
    // Continua 503: é por ele que o app instalado abre a versão guardada no aparelho
    const dormindo = resposta.status === 503 && resposta.headers.get('x-render-routing')?.startsWith('hibernate')
    return dormindo && pedido.method === 'GET' ? espera() : resposta
  },
}
