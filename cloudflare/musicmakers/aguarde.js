// Tela de espera enquanto o Render acorda o servidor
export default `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Music Makers</title>
<style>
  :root { color-scheme: light; --fundo: #f3f4f6; --tinta: #14161a; --suave: #575c66; --trilho: #dfe2e7; --cor: #1f4e8c; --a: #2a64ad; --b: #163a6b }
  [data-tema=escuro] { color-scheme: dark; --fundo: #0c0d10; --tinta: #f3f4f6; --suave: #a5aab5; --trilho: #22252b; --cor: #e6e8ec; --a: #4a505c; --b: #2a2e36 }
  * { box-sizing: border-box; margin: 0 }
  body { min-height: 100dvh; display: grid; grid-template-rows: auto 1fr auto; justify-items: center; gap: 24px; padding: 28px 24px 20px; background: var(--fundo); color: var(--tinta); font: 500 18px/1.5 Figtree, system-ui, sans-serif; text-align: center }
  header { display: flex; align-items: center; gap: 10px; font-size: 22px; font-weight: 800; letter-spacing: -.025em }
  header svg { width: 40px; border-radius: 8px }
  main { align-self: center; display: grid; justify-items: center; width: 100% }
  .palco { position: relative; width: min(340px, 78vw); height: 210px; margin-bottom: 28px }
  .palco img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; transition: opacity 1.2s }
  .palco img.visivel { opacity: 1 }
  h1 { max-width: 14em; font-size: clamp(1.75rem, 6vw, 2.75rem); font-weight: 800; line-height: 1.05; letter-spacing: -.035em; text-wrap: balance }
  .trilho { width: min(340px, 100%); height: 10px; margin-top: 28px; border-radius: 99px; background: var(--trilho); overflow: hidden }
  .trilho i { display: block; height: 100%; border-radius: 99px; background: var(--cor); transform-origin: left; transform: scaleX(.95); animation: avanca 60s cubic-bezier(.3, .4, .6, 1) }
  .trilho.cheio i { animation: none; transform: none; transition: transform .3s }
  .frase { min-height: 1.5em; margin-top: 14px; font-weight: 700 }
  .texto { margin-top: 4px; color: var(--suave); font-size: 16px; text-wrap: balance }
  button { min-height: 48px; margin-top: 24px; padding: 0 24px; border: 0; border-radius: 10px; background: var(--trilho); color: var(--tinta); font: inherit; font-weight: 700; cursor: pointer }
  button:focus-visible, a:focus-visible { outline: 3px solid var(--cor); outline-offset: 3px }
  small { justify-self: end; color: var(--suave); font-size: 12px }
  small a { color: inherit }
  @keyframes avanca { from { transform: scaleX(.02) } }
  @media (max-height: 680px) { body { gap: 12px; padding-top: 18px } .palco { height: 130px; margin-bottom: 14px } .trilho, button { margin-top: 16px } }
  @media (prefers-reduced-motion: reduce) { .palco img { transition: none } }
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
<header><svg viewBox="0 0 512 512" aria-hidden="true"><linearGradient id="f" x2=".4" y2="1"><stop stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></linearGradient><rect width="512" height="512" fill="url(#f)"/><g transform="translate(256 256) scale(1.12) translate(-256 -260)"><path d="M180 346V140L286 236L392 140V346" fill="none" stroke="#fff" stroke-width="46" stroke-linejoin="round"/><g fill="#fff"><ellipse cx="149" cy="360" rx="56" ry="42" transform="rotate(-20 149 360)"/><ellipse cx="361" cy="360" rx="56" ry="42" transform="rotate(-20 361 360)"/></g></g></svg>Music&nbsp;Makers</header>
<main>
  <div class="palco"></div>
  <div role="status">
    <h1>Estamos preparando o palco</h1>
  </div>
  <div class="trilho" role="progressbar" aria-label="Abrindo"><i></i></div>
  <p class="frase" aria-hidden="true">Afinando os instrumentos</p>
  <p class="texto">Leva cerca de 1 minuto. A página abre sozinha.</p>
  <button>Ouvir enquanto espera</button>
</main>
<small>The Entertainer (<span>trecho</span>), <a href="https://incompetech.com" target="_blank" rel="noreferrer">Kevin MacLeod</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></small>
<script>
  const [titulo, trilho, frase, texto] = document.querySelectorAll('h1, .trilho, .frase, .texto')
  const botao = document.querySelector('button')
  const ingles = raiz.lang === 'en'
  const [ouvir, parar] = ingles ? ['Listen while you wait', 'Stop the music'] : ['Ouvir enquanto espera', 'Parar a música']
  botao.textContent = ouvir
  if (ingles) {
    titulo.textContent = 'We are setting the stage'
    trilho.setAttribute('aria-label', 'Opening')
    texto.textContent = 'It takes about 1 minute. The page opens by itself.'
    document.querySelector('small span').textContent = 'excerpt'
  }
  // Uma frase e um instrumento a cada 12 segundos. Depois da última frase, só os instrumentos seguem
  const frases = ingles ? ['Tuning the instruments', 'Checking the sound', 'Putting the setlist together', 'Almost there'] : ['Afinando os instrumentos', 'Passando o som', 'Montando o setlist', 'Quase lá']
  const palco = document.querySelector('.palco')
  let vez = 0
  const mostra = () => {
    frase.textContent = frases[Math.min(vez, frases.length - 1)]
    const nome = ['gaita', 'violao', 'guitarra', 'bateria'][vez++ % 4]
    const imagem = new Image()
    imagem.alt = ''
    imagem.onload = () => {
      const anterior = palco.lastElementChild
      palco.append(imagem)
      imagem.offsetWidth
      imagem.className = 'visivel'
      if (anterior) {
        anterior.className = ''
        setTimeout(() => anterior.remove(), 1300)
      }
    }
    imagem.src = '/instrumentos/' + nome + '-' + raiz.dataset.tema + '.webp'
  }
  // As imagens só entram depois que a tela já abriu
  addEventListener('load', () => {
    mostra()
    setInterval(mostra, 12_000)
  })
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
        trilho.classList.add('cheio')
        document.cookie = 'acordado=1; path=/; max-age=43200; secure; samesite=lax'
        return document.cookie.includes('acordado=') ? location.reload() : location.replace((location.search || '?') + '&acordado' + location.hash)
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
