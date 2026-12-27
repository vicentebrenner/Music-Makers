import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Dias } from './Dias'
import { numero } from './numero'
import { Quadro } from './Quadro'

type Resumo = {
  contas: number
  semConfirmar: number
  bandas: number
  ativosHoje: number
  ativos7: number
  ativos30: number
  novas7: number
  novas30: number
  antigas: number
  voltaram: number
  demonstracao30: number
  dias: { dia: string; ativos: number; novas: number }[]
}

export function VisaoGeral() {
  const { dados: d, falhou, recarrega } = useBusca<Resumo>('/resumo')
  return (
    <>
      <Titulo texto="Visão geral" descricao="Quem usa o app. A demonstração fica fora das contas." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!d && !falhou && <Carregando />}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Quadro nome="Contas" valor={numero(d.contas)} detalhe={d.semConfirmar ? `${numero(d.semConfirmar)} ainda sem confirmar` : undefined} />
            <Quadro nome="Bandas" valor={numero(d.bandas)} />
            <Quadro nome="Contas novas" valor={numero(d.novas30)} detalhe={`em 30 dias, ${numero(d.novas7)} na última semana`} />
            <Quadro nome="Ativos" valor={numero(d.ativos30)} detalhe={`em 30 dias, ${numero(d.ativos7)} na semana e ${numero(d.ativosHoje)} hoje`} />
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <Dias titulo="Pessoas ativas" dias={d.dias.map(({ dia, ativos }) => ({ dia, valor: ativos }))} />
            <Dias titulo="Contas novas" dias={d.dias.map(({ dia, novas }) => ({ dia, valor: novas }))} />
            <Quadro
              nome="Voltaram"
              valor={d.antigas ? `${Math.round((d.voltaram / d.antigas) * 100)}%` : '0%'}
              detalhe={`${numero(d.voltaram)} de ${numero(d.antigas)} contas com mais de uma semana abriram o app nos últimos 30 dias`}
            />
            <Quadro nome="Demonstração" valor={numero(d.demonstracao30)} detalhe="entradas em 30 dias" />
          </div>
        </>
      )}
    </>
  )
}
