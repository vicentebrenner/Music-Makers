import { CalendarDays, Plus } from 'lucide-react'
import { useState } from 'react'
import type { Agenda as DadosAgenda, Evento } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { Cartao } from './Cartao'
import { agora, chave, diaDe, diasDoMes } from './datas'
import { feriadoDe } from './feriados'
import { ExcluirEvento, FormularioEvento } from './FormularioEvento'
import { Mes } from './Mes'

export function Agenda() {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  if (banda) return <AgendaDaBanda key={banda.banda.id} bandaId={banda.banda.id} />
  return (
    <>
      <Titulo texto={t.agenda.titulo} descricao={t.agenda.sobre} />
      <Vazio Icone={CalendarDays} texto={t.painel.semBanda} />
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

  const feriado = escolhido && feriadoDe(escolhido)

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

  const marcar = dados?.podeEditar && (
    <button className={estiloBotao} onClick={() => setFormulario({ dia: escolhido || (mesAtual ? hoje : chave(mes)) })}>
      <Plus size={20} /> {t.agenda.marcar}
    </button>
  )

  return (
    <>
      <Titulo texto={t.agenda.titulo} descricao={t.agenda.sobre}>
        {marcar}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[380px_1fr]">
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
        <div className="grid min-w-0 grid-cols-1 gap-3">
          {escolhido && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button className={`${estiloLeve} bg-aba`} onClick={() => setEscolhido('')}>{t.agenda.mesTodo}</button>
              {feriado && <b>{t.agenda.feriados[feriado]}</b>}
            </div>
          )}
          {!dados && !falhou && <Carregando quantos={3} className="" />}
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
          {lista?.length === 0 && <Vazio Icone={CalendarDays} texto={t.agenda.vazio}>{marcar}</Vazio>}
        </div>
      </div>
      {formulario && (
        <FormularioEvento
          bandaId={bandaId}
          evento={formulario.evento}
          diaInicial={formulario.dia}
          ultimo={dados?.eventos.findLast((e) => e.tipo === 'ENSAIO')}
          aoFechar={() => setFormulario(undefined)}
        />
      )}
      {excluindo && <ExcluirEvento evento={excluindo} aoFechar={() => setExcluindo(undefined)} />}
    </>
  )
}
