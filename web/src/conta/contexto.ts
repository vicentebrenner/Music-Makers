import { createContext, useContext } from 'react'
import type { Usuario } from '../api/cliente'

export type ValorSessao = {
  // undefined: ainda carregando. null: ninguém entrou
  usuario: Usuario | null | undefined
  entra: (usuario: Usuario) => void
  atualiza: () => Promise<void>
  sai: () => Promise<void>
}

export const ContextoSessao = createContext<ValorSessao | null>(null)

export function useSessao() {
  const valor = useContext(ContextoSessao)
  if (!valor) throw new Error('useSessao fora de <Sessao>')
  return valor
}
