import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { numero } from './numero'

type DadosUso = {
  bandas: number
  partes: { tela: keyof typeof PARTES; bandas: number; mudancas30: number }[]
  ativos30: number
  celular: number
  computador: number
  instalado: number
}

const PARTES = { AGENDA: 'Agenda', REPERTORIO: 'Repertório', CAIXA: 'Financeiro', BANDA: 'Mais de um integrante', VAGAS: 'Vagas', NEGOCIACOES: 'Negociações' }

export function Uso() {
  const { dados: d, falhou, recarrega } = useBusca<DadosUso>('/uso')
  return (
    <>
      <Titulo texto="Uso" descricao="Quais partes do app as bandas usam e em qual aparelho. Serve para decidir o que melhorar primeiro." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!d && !falhou && <Carregando />}
      {d && (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <Proporcoes
            titulo="Partes do app"
            sobre={`Quantas das ${numero(d.bandas)} bandas já cadastraram algo em cada parte`}
            total={d.bandas}
            linhas={d.partes.map((p) => ({ nome: PARTES[p.tela], valor: p.bandas, detalhe: `${numero(p.mudancas30)} ${p.mudancas30 === 1 ? 'mudança' : 'mudanças'} em 30 dias` })).sort((a, b) => b.valor - a.valor)}
          />
          <Proporcoes
            titulo="Aparelhos"
            sobre={`Das ${numero(d.ativos30)} pessoas ativas em 30 dias. Uma pessoa pode usar mais de um`}
            total={d.ativos30}
            linhas={[
              { nome: 'Celular ou tablet', valor: d.celular },
              { nome: 'Computador', valor: d.computador },
              { nome: 'App instalado', valor: d.instalado },
            ]}
          />
        </div>
      )}
    </>
  )
}

type Proporcao = { titulo: string; sobre: string; total: number; linhas: { nome: string; valor: number; detalhe?: string }[] }

function Proporcoes({ titulo, sobre, total, linhas }: Proporcao) {
  return (
    <section className="min-w-0 rounded-xl bg-aba p-5">
      <h2 className="text-2xl">{titulo}</h2>
      <p className="mt-2 text-[15px] text-wrap text-suave">{sobre}</p>
      <ul className="mt-5 grid gap-5">
        {linhas.map(({ nome, valor, detalhe }) => {
          const parte = total ? Math.round((valor / total) * 100) : 0
          return (
            <li key={nome}>
              <p className="flex justify-between gap-3"><b>{nome}</b><span className="tabular-nums">{numero(valor)} <span className="text-suave">({parte}%)</span></span></p>
              <i className="mt-1.5 block h-3 overflow-hidden rounded bg-fundo"><b className="block h-full rounded bg-show" style={{ width: `${parte}%` }} /></i>
              {detalhe && <p className="mt-1 text-[15px] text-suave">{detalhe}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
