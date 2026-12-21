import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { Agenda as DadosAgenda, Evento } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { estiloBotao } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { usePreferencias } from '../preferencias/contexto'
import { Cartao } from './Cartao'
import { agora, chave, diaDe, diasDoMes } from './datas'
import { ExcluirEvento, FormularioEvento } from './FormularioEvento'
import { Mes } from './Mes'

export function Agenda() {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  if (banda) return <AgendaDaBanda key={banda.banda.id} bandaId={banda.banda.id} />
  return (
    <>
      <Titulo texto={t.agenda.titulo} />
      <p className="text-suave">{t.painel.semBanda}</p>
    </>
  )
}

function AgendaDaBanda({ bandaId }: { bandaId: number }) {
  const { t } = usePreferencias()
  const [momento] = useState(agora)
  const hoje = diaDe(momento)
  const mesDeHoje = () => new Date(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1, 1)
  const [mes, setMes] = useState(mesDeHoje)
  const [escolhido, setEscolhido] = useState('')
  const [formulario, setFormulario] = useState<{ evento?: Evento; dia: string }>()
  const [excluindo, setExcluindo] = useState<Evento>()
  const dias = diasDoMes(mes)
  const { dados, falhou, recarrega } = useBusca<DadosAgenda>(`/eventos/banda/${bandaId}?de=${chave(dias[0])}&ate=${chave(dias.at(-1)!)}`)

  const doMes = chave(mes).slice(0, 7)
  const mesAtual = hoje.startsWith(doMes)
  // Sem dia escolhido, o mês atual mostra só o que ainda vem
  const lista = dados?.eventos.filter((e) =>
    escolhido ? diaDe(e.inicio) === escolhido : e.inicio.startsWith(doMes) && (!mesAtual || e.fim > momento),
  )
  const mudaMes = (passo: number) => {
    setMes(passo ? new Date(mes.getFullYear(), mes.getMonth() + passo, 1) : mesDeHoje())
    setEscolhido('')
  }

  return (
    <>
      <Titulo texto={t.agenda.titulo}>
        {dados?.podeEditar && (
          <button className={estiloBotao} onClick={() => setFormulario({ dia: escolhido || (mesAtual ? hoje : chave(mes)) })}>
            <Plus size={20} /> {t.agenda.marcar}
          </button>
        )}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
        <Mes
          mes={mes}
          dias={dias}
          hoje={hoje}
          escolhido={escolhido}
          eventos={dados?.eventos ?? []}
          aoEscolher={(dia) => setEscolhido(dia === escolhido ? '' : dia)}
          aoMudar={mudaMes}
          aoSoltar={(id, dia) => {
            const evento = dados?.eventos.find((e) => e.id === id)
            if (evento) setFormulario({ evento, dia })
          }}
        />
        <div className="grid min-w-0 gap-3">
          {escolhido && (
            <button className="min-h-11 justify-self-start font-bold underline" onClick={() => setEscolhido('')}>{t.agenda.mesTodo}</button>
          )}
          {lista?.map((evento) => (
            <Cartao
              key={evento.id}
              evento={evento}
              passou={evento.fim <= momento}
              podeEditar={dados!.podeEditar}
              aoEditar={() => setFormulario({ evento, dia: diaDe(evento.inicio) })}
              aoExcluir={() => setExcluindo(evento)}
            />
          ))}
          {lista?.length === 0 && <p className="rounded-[28px] bg-aba p-6 text-suave">{t.agenda.vazio}</p>}
        </div>
      </div>
      {formulario && (
        <FormularioEvento
          bandaId={bandaId}
          evento={formulario.evento}
          diaInicial={formulario.dia}
          aoFechar={() => setFormulario(undefined)}
        />
      )}
      {excluindo && <ExcluirEvento evento={excluindo} aoFechar={() => setExcluindo(undefined)} />}
    </>
  )
}
