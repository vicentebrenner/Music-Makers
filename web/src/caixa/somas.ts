import type { Lancamento } from '../api/cliente'
import type { Textos } from '../preferencias/pt'

export const nomeDo = (l: Lancamento) => l.descricao || l.categoria
export const situacaoDe = ({ tipo, status }: Lancamento, t: Textos) => (tipo === 'RECEITA' && status === 'PAGO' ? t.caixa.recebido : t.caixa.situacoes[status])

export function somas(lancamentos: Lancamento[]) {
  const soma = (tipo: string, status: string) => lancamentos.reduce((total, l) => (l.tipo === tipo && l.status === status ? total + l.valor : total), 0)
  return { entrou: soma('RECEITA', 'PAGO'), saiu: soma('DESPESA', 'PAGO'), aReceber: soma('RECEITA', 'PENDENTE'), aPagar: soma('DESPESA', 'PENDENTE') }
}

export function gastosPorCategoria(lancamentos: Lancamento[]) {
  const totais = new Map<string, number>()
  for (const l of lancamentos) if (l.tipo === 'DESPESA' && l.status === 'PAGO') totais.set(l.categoria, (totais.get(l.categoria) ?? 0) + l.valor)
  return [...totais].sort(([, a], [, b]) => b - a)
}

export function pagoPorPessoa(lancamentos: Lancamento[]) {
  const totais = new Map<number, { pessoa: NonNullable<Lancamento['pessoa']>; pago: number; falta: number }>()
  for (const { tipo, pessoa, status, valor } of lancamentos) {
    if (tipo !== 'DESPESA' || !pessoa) continue
    const total = totais.get(pessoa.id) ?? { pessoa, pago: 0, falta: 0 }
    total[status === 'PAGO' ? 'pago' : 'falta'] += valor
    totais.set(pessoa.id, total)
  }
  return [...totais.values()].sort((a, b) => b.pago - a.pago || b.falta - a.falta)
}
