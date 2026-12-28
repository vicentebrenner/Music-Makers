import { CalendarDays, Plus } from 'lucide-react'
import { useState } from 'react'
import type { Agenda as DadosAgenda, Evento } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useNovo } from '../api/useNovo'
import { useBanda } from '../banda/contexto'
import { SemBanda } from '../banda/SemBanda'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { Cartao } from './Cartao'
import { agora, chave, diaDe, diaPorExtenso, diasDoMes, somaDias } from './datas'
import { feriadoDe } from './feriados'
import { ExcluirEvento, FormularioEvento } from './FormularioEvento'
import { Mes } from './Mes'

const DIAS_A_FRENTE = 60
const MOSTRA = 6

export function Agenda() {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  if (banda) return <AgendaDaBanda key={banda.banda.id} bandaId={banda.banda.id} />
  return (
    <>
      <Titulo texto={t.agenda.titulo} />
      <SemBanda Icone={CalendarDays} />
    </>
  )
}

function AgendaDaBanda({ bandaId }: { bandaId: number }) {
  const { t, idioma } = usePreferencias()
  const [momento] = useState(agora)
  const hoje = diaDe(momento)
  const mesDeHoje = () => new Date(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1, 1)
  const [mes, setMes] = useState(mesDeHoje)
  const [escolhido, setEscolhido] = useState('')
  const [formulario, setFormulario] = useState<{ evento?: Evento; dia: string }>()
  const [excluindo, setExcluindo] = useState<Evento>()
  const [novo, fechaNovo] = useNovo()
  const dias = diasDoMes(mes)
  const { dados, falhou, recarrega } = useBusca<DadosAgenda>(`/eventos/banda/${bandaId}?de=${chave(dias[0])}&ate=${chave(dias.at(-1)!)}`)

  const feriado = escolhido && feriadoDe(escolhido)

  const doMes = chave(mes).slice(0, 7)
  const mesAtual = hoje.startsWith(doMes)
  // No mês atual, sem dia escolhido, a lista é a do que vem pela frente, mesmo que caia no mês seguinte
  const vindo = mesAtual && !escolhido
  const { dados: proximos } = useBusca<DadosAgenda>(vindo ? `/eventos/banda/${bandaId}?de=${hoje}&ate=${chave(somaDias(new Date(`${hoje}T12:00`), DIAS_A_FRENTE))}` : null)
  const lista = vindo
    ? proximos?.eventos.filter((e) => e.fim > momento).slice(0, MOSTRA)
    : dados?.eventos.filter((e) => (escolhido ? diaDe(e.inicio) === escolhido : e.inicio.startsWith(doMes)))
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
      <Titulo texto={t.agenda.titulo}>
        {marcar}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      <Mes
        grande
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
      <div className="mt-8 mb-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">{escolhido ? [diaPorExtenso(escolhido, idioma), feriado && t.agenda.feriados[feriado]].filter(Boolean).join(' · ') : mesAtual ? t.agenda.proximos : t.agenda.doMes}</h2>
        {escolhido && <button className={`${estiloLeve} bg-aba`} onClick={() => setEscolhido('')}>{t.agenda.mesTodo}</button>}
      </div>
      {!lista && !falhou && <Carregando quantos={2} />}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {lista?.map((evento) => (
          <Cartao
            key={evento.id}
            evento={evento}
            passou={evento.fim <= momento}
            podeEditar={dados?.podeEditar ?? false}
            aoEditar={() => setFormulario({ evento, dia: diaDe(evento.inicio) })}
            aoExcluir={() => setExcluindo(evento)}
          />
        ))}
      </div>
      {lista?.length === 0 && <Vazio Icone={CalendarDays} texto={t.agenda.vazio}>{marcar}</Vazio>}
      {(formulario || (novo && dados?.podeEditar)) && (
        <FormularioEvento
          bandaId={bandaId}
          evento={formulario?.evento}
          diaInicial={formulario?.dia ?? hoje}
          ultimo={dados?.eventos.findLast((e) => e.tipo === 'ENSAIO')}
          aoFechar={() => {
            setFormulario(undefined)
            if (novo) fechaNovo()
          }}
        />
      )}
      {excluindo && <ExcluirEvento evento={excluindo} aoFechar={() => setExcluindo(undefined)} />}
    </>
  )
}
