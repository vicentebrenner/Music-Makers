import type { Pedido } from './Acao'
import type { TIPOS } from './comum'

export const bloqueia = (p: { tipo: Exclude<keyof typeof TIPOS, 'CANDIDATURA'>; id: number; nome: string; bloqueada: boolean }): Pedido =>
  p.bloqueada
    ? { titulo: 'Liberar?', texto: `${p.nome} não volta sozinho: quem cuida pode ligar de novo quando quiser.`, botao: 'Liberar', metodo: 'DELETE', caminho: `/publicos/${p.tipo}/${p.id}/bloqueio` }
    : {
        titulo: 'Tirar do ar?', texto: `${p.nome} some para todo mundo, e quem cuida recebe um aviso no app. Só volta depois que você liberar.`,
        botao: 'Tirar do ar', perigo: true, metodo: 'PUT', caminho: `/publicos/${p.tipo}/${p.id}/bloqueio`,
      }

export const suspende = (c: { id: number; nome: string; suspensa: boolean }): Pedido =>
  c.suspensa
    ? { titulo: 'Reativar conta?', texto: `${c.nome} volta a entrar no app.`, botao: 'Reativar', metodo: 'DELETE', caminho: `/usuarios/${c.id}/suspensao` }
    : {
        titulo: 'Suspender conta?', texto: `${c.nome} sai do app imediatamente e não entra mais. A página pública sai do ar. Nada é apagado, e você pode reativar.`,
        botao: 'Suspender', perigo: true, metodo: 'PUT', caminho: `/usuarios/${c.id}/suspensao`,
      }
