import type { Negociacao } from '../api/cliente'

export const ETAPAS = ['CONTATO', 'PROPOSTA', 'NEGOCIANDO', 'RESERVADA', 'FECHADO'] as const
export const MOTIVOS = ['PRECO', 'DATA', 'SEM_RESPOSTA', 'OUTRO'] as const
export type Etapa = Negociacao['etapa']

export const aberta = ({ etapa }: Negociacao) => etapa !== 'FECHADO' && etapa !== 'PERDIDA'
// Segura a data: reservada, ou fechada sem o show na agenda ainda
export const seguraData = ({ etapa, dia, eventoId }: Negociacao) => dia !== null && eventoId === null && (etapa === 'RESERVADA' || etapa === 'FECHADO')
export const diasParado = (n: Negociacao) => (aberta(n) ? Math.floor((Date.now() - Date.parse(n.mudouEm)) / 864e5) : 0)
