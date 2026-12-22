import aguarde from './aguarde.js'

// Um monitor externo chama /checagem-uptime a cada 10 min. No horário abaixo (Brasília), a checagem
// mantém o Render acordado. Fora dele responde 200 sem tocar no Render, que dorme após 15 min.
const ABRE = 11
const FECHA = 22
const SITE = 'https://musicmakers.vicentebrenner.com/'

// O servidor leva cerca de 1 min para acordar. Nos primeiros minutos a falha não conta
const AQUECIMENTO_MIN = 15

const relogio = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })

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
  const { hour, minute } = Object.fromEntries(relogio.formatToParts(new Date()).map((p) => [p.type, Number(p.value)]))
  if (hour < ABRE || hour >= FECHA) return responde(200, 'fora do horario')

  if ((hour - ABRE) * 60 + minute < AQUECIMENTO_MIN) {
    contexto.waitUntil(noAr())
    return responde(200, 'acordando')
  }
  return (await noAr()) ? responde(200, 'no ar') : responde(503, 'fora do ar')
}

const cabecalhosDaEspera = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Retry-After': '60',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
}

export default {
  async fetch(pedido, env, contexto) {
    if (new URL(pedido.url).pathname === '/checagem-uptime') return checagem(contexto)

    const resposta = await fetch(pedido)
    // Com o servidor dormindo, o Render manda uma tela dele para o navegador. A nossa entra no lugar.
    // Continua 503: é por ele que o app instalado abre a versão guardada no aparelho
    const dormindo = resposta.status === 503 && resposta.headers.get('x-render-routing')?.startsWith('hibernate')
    return dormindo && pedido.method === 'GET' ? new Response(aguarde, { status: 503, headers: cabecalhosDaEspera }) : resposta
  },
}
