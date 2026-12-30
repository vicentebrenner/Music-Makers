import { noIdioma } from '../perfil/listas'
import type { Idioma } from '../preferencias/contexto'

// O banco guarda em português; a tela mostra no idioma escolhido. As seis primeiras são as do formulário
const categorias: Record<string, string> = {
  Show: 'Gig', Transporte: 'Transport', Equipamento: 'Gear', Estúdio: 'Studio', Divulgação: 'Promotion', Alimentação: 'Food', Cachê: 'Fee', Outros: 'Other',
}
export const doFormulario = Object.keys(categorias).slice(0, 6)

// Antes, quem usava em inglês gravava em inglês
export const categoriaOriginal = (nome: string) => Object.keys(categorias).find((c) => categorias[c] === nome) ?? nome
export const categoriaNoIdioma = (nome: string, idioma: Idioma) => noIdioma(categoriaOriginal(nome), categorias, idioma)

// Cada categoria conhecida tem sempre a mesma cor. As criadas pela banda ficam em cinza
export const corDaCategoria = (nome: string) => {
  const original = categoriaOriginal(nome)
  const i = original === 'Cachê' ? 0 : doFormulario.indexOf(original)
  return i < 0 ? 'var(--suave)' : `var(--c${i + 1})`
}
