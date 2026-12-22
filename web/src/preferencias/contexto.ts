import { createContext, useContext } from 'react'
import type { Textos } from './pt'

export type Tema = 'claro' | 'escuro'
export type Idioma = 'pt-BR' | 'en'

export type ValorPreferencias = {
  tema: Tema
  idioma: Idioma
  temaEscolhido: Tema | 'sistema'
  idiomaEscolhido: Idioma | 'sistema'
  t: Textos
  escolheTema: (tema: Tema | 'sistema') => void
  escolheIdioma: (idioma: Idioma | 'sistema') => void
}

export const ContextoPreferencias = createContext<ValorPreferencias | null>(null)

export function usePreferencias() {
  const valor = useContext(ContextoPreferencias)
  if (!valor) throw new Error('usePreferencias fora de <Preferencias>')
  return valor
}
