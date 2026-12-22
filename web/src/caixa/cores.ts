import type { Textos } from '../preferencias/pt'

// Cada categoria conhecida tem sempre a mesma cor. As criadas pela banda ficam em cinza
export const corDaCategoria = (nome: string, t: Textos) => {
  const i = nome === 'Cachê' ? 0 : t.caixa.categorias.indexOf(nome)
  return i < 0 ? 'var(--suave)' : `var(--c${i + 1})`
}
