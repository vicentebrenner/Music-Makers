import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Dias } from './Dias'
import { numero } from './numero'
import { Principais, type Resumo } from './Principais'
import { Quadro } from './Quadro'

export function VisaoGeral() {
  const { dados: d, falhou, recarrega } = useBusca<Resumo>('/resumo')
  return (
    <>
      <Titulo texto="Visão geral" descricao="Quantas pessoas usam o app e se elas estão voltando. Serve para saber se o Music Makers está crescendo." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!d && !falhou && <Carregando />}
      {d && (
        <>
          <Principais resumo={d} />
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <Dias titulo="Pessoas ativas" explica="Quantas pessoas abriram o app em cada dia. Toque em um dia para ver o número." dias={d.dias.map(({ dia, ativos }) => ({ dia, valor: ativos }))} />
            <Dias titulo="Contas novas" explica="Quantas contas foram criadas em cada dia." dias={d.dias.map(({ dia, novas }) => ({ dia, valor: novas }))} />
            <Quadro
              nome="Voltaram"
              valor={d.antigas ? `${Math.round((d.voltaram / d.antigas) * 100)}%` : 'Ainda sem dados'}
              explica={d.antigas ? `Das ${numero(d.antigas)} contas com mais de uma semana, ${numero(d.voltaram)} abriram o app nos últimos 30 dias. Quanto maior, mais gente continua usando.` : 'Aparece quando existir conta com mais de uma semana.'}
            />
            <Quadro nome="Demonstração" valor={numero(d.demonstracao30)} mudou={d.demonstracao30 - d.demonstracao30Antes} desde="que no mês anterior" explica="Quantas vezes alguém abriu a banda fictícia da página inicial nos últimos 30 dias." />
          </div>
        </>
      )}
    </>
  )
}
