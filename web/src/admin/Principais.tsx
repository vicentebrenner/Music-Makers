import { numero } from './numero'
import { Quadro } from './Quadro'

export type Resumo = {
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
  // Dos 30 dias anteriores aos últimos 30
  ativos30Antes: number
  novas30Antes: number
  demonstracao30Antes: number
  bandas30: number
  dias: { dia: string; ativos: number; novas: number }[]
}

export function Principais({ resumo: d }: { resumo: Resumo }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Quadro nome="Contas" valor={numero(d.contas)} mudou={d.novas30} desde="em 30 dias" explica={`Todas as contas criadas, menos a demonstração.${d.semConfirmar ? ` ${numero(d.semConfirmar)} ainda sem confirmar o e-mail.` : ''}`} />
      <Quadro nome="Bandas" valor={numero(d.bandas)} mudou={d.bandas30} desde="em 30 dias" explica="Bandas que existem hoje. A demonstração e as Bandas de Teste ficam de fora." />
      <Quadro nome="Contas novas" valor={numero(d.novas30)} mudou={d.novas30 - d.novas30Antes} desde="que no mês anterior" explica={`Criadas nos últimos 30 dias. Na última semana foram ${numero(d.novas7)}.`} />
      <Quadro nome="Ativos" valor={numero(d.ativos30)} mudou={d.ativos30 - d.ativos30Antes} desde="que no mês anterior" explica={`Pessoas diferentes que abriram o app nos últimos 30 dias. Na semana, ${numero(d.ativos7)}; hoje, ${numero(d.ativosHoje)}.`} />
    </div>
  )
}
