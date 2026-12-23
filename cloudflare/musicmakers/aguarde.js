// Tela de espera enquanto o Render acorda o servidor
export default `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Music Makers</title>
<style>
  :root { color-scheme: light; --fundo: #fff; --tinta: #17181c; --suave: #5b5e68; --trilho: #eef0f4; --cor: #d02832; --a: #ef4550; --b: #a3121d }
  [data-tema=escuro] { color-scheme: dark; --fundo: #111113; --tinta: #f4f3f8; --suave: #aeabb8; --trilho: #232327; --cor: #7c4dff; --a: #7c4dff; --b: #3a12b8 }
  * { box-sizing: border-box; margin: 0 }
  body { min-height: 100dvh; display: grid; place-content: center; justify-items: center; padding: 24px; background: var(--fundo); color: var(--tinta); font: 500 18px/1.5 Figtree, system-ui, sans-serif; text-align: center }
  main { display: grid; justify-items: center }
  .marca { position: relative; width: 184px; height: 184px; display: grid; place-items: center; margin-bottom: 36px }
  .marca svg { width: 104px; border-radius: 26px }
  .marca i { position: absolute; inset: 0; border-radius: 50%; border: 7px solid var(--trilho); border-top-color: var(--cor); animation: gira 1s linear infinite }
  h1 { max-width: 14em; font-size: clamp(1.625rem, 6vw, 2.75rem); font-weight: 800; line-height: 1.05; letter-spacing: -.035em; text-wrap: balance }
  p { margin-top: 16px; color: var(--suave); text-wrap: balance }
  button { min-height: 48px; margin-top: 32px; padding: 0 24px; border: 0; border-radius: 99px; background: var(--trilho); color: var(--tinta); font: inherit; font-weight: 700; cursor: pointer }
  button:focus-visible, a:focus-visible { outline: 3px solid var(--cor); outline-offset: 3px }
  small { margin-top: 12px; color: var(--suave); font-size: 14px }
  small a { color: inherit }
  @keyframes gira { to { rotate: 1turn } }
  @media (prefers-reduced-motion: reduce) { .marca i { animation-duration: 4s } }
</style>
<script>
  // Mesmas escolhas de tema e idioma do site (web/public/preferencias.js)
  const salvo = (chave) => { try { return localStorage.getItem(chave) } catch { return null } }
  const raiz = document.documentElement
  raiz.dataset.tema = salvo('tema-escolhido') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro')
  raiz.lang = salvo('idioma-escolhido') ?? (navigator.language.startsWith('pt') ? 'pt-BR' : 'en')
</script>
</head>
<body>
<main role="status">
  <div class="marca">
    <i></i>
    <svg viewBox="0 0 512 512" aria-hidden="true"><linearGradient id="f" x2=".4" y2="1"><stop stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></linearGradient><rect width="512" height="512" fill="url(#f)"/><g transform="translate(256 256) scale(1.12) translate(-256 -260)"><path d="M180 346V140L286 236L392 140V346" fill="none" stroke="#fff" stroke-width="46" stroke-linejoin="round"/><g fill="#fff"><ellipse cx="149" cy="360" rx="56" ry="42" transform="rotate(-20 149 360)"/><ellipse cx="361" cy="360" rx="56" ry="42" transform="rotate(-20 361 360)"/></g></g></svg>
  </div>
  <h1>Aguarde, o Music&nbsp;Makers está iniciando</h1>
  <p>Leva cerca de 1 minuto. A página abre sozinha.</p>
</main>
<button>Ouvir enquanto espera</button>
<small>The Entertainer (<span>trecho</span>), <a href="https://incompetech.com" target="_blank" rel="noreferrer">Kevin MacLeod</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></small>
<script>
  const [titulo, texto] = document.querySelectorAll('h1, p')
  const botao = document.querySelector('button')
  const ingles = raiz.lang === 'en'
  const [ouvir, parar] = ingles ? ['Listen while you wait', 'Stop the music'] : ['Ouvir enquanto espera', 'Parar a música']
  botao.textContent = ouvir
  if (ingles) {
    titulo.textContent = 'Hold on, Music\\u00a0Makers is starting'
    texto.textContent = 'It takes about 1 minute. The page opens by itself.'
    document.querySelector('small span').textContent = 'excerpt'
  }
  let audio
  botao.onclick = async () => {
    if (audio) {
      const toca = audio.state !== 'running'
      botao.textContent = toca ? parar : ouvir
      return toca ? audio.resume() : audio.suspend()
    }
    // No iPhone, sem isto a chave de silencioso corta o som da página
    if (navigator.audioSession) navigator.audioSession.type = 'playback'
    audio = new AudioContext()
    audio.resume()
    botao.textContent = parar
    try {
      const resposta = await fetch('/espera/the-entertainer.mp3')
      if (!resposta.ok) throw new Error(resposta.status)
      const musica = new AudioBufferSourceNode(audio, { buffer: await audio.decodeAudioData(await resposta.arrayBuffer()), loop: true })
      musica.connect(audio.destination)
      musica.start()
    } catch {
      audio.close()
      audio = undefined
      botao.textContent = ouvir
    }
  }
  const comeco = Date.now()
  const confere = async () => {
    try {
      const resposta = await fetch('/api/sessao', { cache: 'no-store', signal: AbortSignal.timeout(60_000) })
      if (resposta.ok) {
        document.cookie = 'acordado=1; path=/; max-age=43200; secure; samesite=lax'
        return document.cookie.includes('acordado=') ? location.reload() : location.replace('?acordado' + location.hash)
      }
    } catch {}
    if (Date.now() - comeco > 180_000) texto.textContent = ingles ? 'It is taking longer than usual. We keep trying.' : 'Está demorando mais que o normal. Seguimos tentando.'
    setTimeout(confere, 3000)
  }
  confere()
</script>
</body>
</html>
`
