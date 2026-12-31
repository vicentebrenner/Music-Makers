import { createContext, useContext } from 'react'
import type { Usuario } from '../api/cliente'

export type ValorSessao = {
  // undefined: ainda carregando. null: ninguém entrou
  usuario: Usuario | null | undefined
  // O servidor não respondeu a primeira pergunta: não dá para saber se a pessoa saiu
  falhou: boolean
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

// Até o servidor responder, o topo do site já mostra o botão certo
export const pareceLogado = () => {
  try {
    return localStorage.getItem('conta') !== null
  } catch {
    return false
  }
}
// Continua valendo depois de sair: quem já teve conta aqui vê "Entrar" em vez de "Criar conta"
export const jaTeveConta = () => {
  try {
    return localStorage.getItem('ja-entrou') !== null
  } catch {
    return false
  }
}
export const lembraConta = (entrou: boolean, demonstracao?: boolean) => {
  try {
    if (entrou && !demonstracao) localStorage.setItem('ja-entrou', '1')
    if (entrou) localStorage.setItem('conta', '1')
    else localStorage.removeItem('conta')
  } catch {
    // Navegador sem armazenamento
  }
}
