import type { Pedido } from './Acao'
import type { TIPOS } from './comum'

export const bloqueia = (p: { tipo: keyof typeof TIPOS; id: number; nome: string; bloqueada: boolean }): Pedido =>
  p.bloqueada
    ? { titulo: 'Liberar?', texto: `${p.nome} não volta sozinho: quem cuida pode ligar de novo quando quiser.`, botao: 'Liberar', metodo: 'DELETE', caminho: `/publicos/${p.tipo}/${p.id}/bloqueio` }
    : {
        titulo: 'Tirar do ar?', texto: `${p.nome} some para todo mundo, e quem cuida recebe um aviso no app. Só volta depois que você liberar.`,
        botao: 'Tirar do ar', perigo: true, metodo: 'PUT', caminho: `/publicos/${p.tipo}/${p.id}/bloqueio`,
      }
