// Roda antes da página aparecer, para não piscar no tema errado
(() => {
  const salvo = (chave, opcoes) => {
    try {
      const valor = localStorage.getItem(chave)
      return opcoes.includes(valor) ? valor : null
    } catch {
      return null
    }
  }
  const raiz = document.documentElement
  const escuro = matchMedia('(prefers-color-scheme: dark)').matches
  raiz.dataset.tema = salvo('tema-escolhido', ['claro', 'escuro']) ?? (escuro ? 'escuro' : 'claro')
  raiz.lang = salvo('idioma-escolhido', ['pt-BR', 'en']) ?? (navigator.language.startsWith('pt') ? 'pt-BR' : 'en')
  // A maior imagem da página inicial começa a baixar junto com o código, sem esperar por ele
  if (location.pathname === '/') {
    const foto = document.createElement('link')
    Object.assign(foto, { rel: 'preload', as: 'image', href: `/instrumentos/gaita-${raiz.dataset.tema}.webp`, fetchPriority: 'high' })
    document.head.append(foto)
  }
})()
