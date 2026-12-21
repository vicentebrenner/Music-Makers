import { createContext, useContext } from 'react'
import type { Textos } from './pt'

export type Tema = 'claro' | 'escuro'
export type Idioma = 'pt-BR' | 'en'

export type ValorPreferencias = {
  tema: Tema
  idioma: Idioma
  t: Textos
  escolheTema: (tema: Tema) => void
  escolheIdioma: (idioma: Idioma) => void
}

export const ContextoPreferencias = createContext<ValorPreferencias | null>(null)

export function usePreferencias() {
  const valor = useContext(ContextoPreferencias)
  if (!valor) throw new Error('usePreferencias fora de <Preferencias>')
  return valor
}
