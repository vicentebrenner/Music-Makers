import { CalendarClock, CalendarDays, List, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Agenda as DadosAgenda, Evento, Negociacao } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useNovo } from '../api/useNovo'
import { useBanda } from '../banda/contexto'
import { SemBanda } from '../banda/SemBanda'
import { reais } from '../caixa/dinheiro'
import { useEscondido } from '../caixa/useEscondido'
import { Carregando } from '../componentes/Carregando'
import { Escolha } from '../componentes/Escolha'
import { estiloBotao, estiloContorno, estiloLeve } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { Google } from '../componentes/Google'
import { JanelaCalendario } from '../painel/LinkCalendario'
import { seguraData } from '../negociacoes/etapas'
import { usePreferencias } from '../preferencias/contexto'
import { agora, chave, diaDe, diaPorExtenso, diasDoMes, somaDias } from './datas'
import { feriadoDe } from './feriados'
import { FormularioEvento } from './FormularioEvento'
import { Linha } from './Linha'
import { Mes } from './Mes'

const SEMANAS = 6
const MOSTRA = 6
// Até quando a lista olha: embaixo do calendário, só os primeiros
const DIAS_A_FRENTE = { mes: 60, lista: 180 }

export function Agenda() {
  const { t } = usePreferencias()
  const { banda, escolhe } = useBanda()
  if (banda) return <AgendaDaBanda key={banda.banda.id} bandaId={banda.banda.id} />
  return (
    <>
      <Titulo texto={t.agenda.titulo} />
      <SemBanda Icone={CalendarDays} escolhe={escolhe} />
    </>
  )
}

function AgendaDaBanda({ bandaId }: { bandaId: number }) {
  const { t, idioma } = usePreferencias()
  const [momento] = useState(agora)
  const hoje = diaDe(momento)
  const dataDeHoje = new Date(`${hoje}T12:00`)
  const [vista, setVista] = useState<'mes' | 'lista'>(() => (localStorage.getItem('agenda') === 'lista' ? 'lista' : 'mes'))
  // Sem mês escolhido, o calendário começa na semana de hoje
  const [mes, setMes] = useState<Date>()
  const [escolhido, setEscolhido] = useState('')
  const [formulario, setFormulario] = useState<{ evento?: Evento; dia: string }>()
  const [conectando, setConectando] = useState(false)
  const [novo, fechaNovo] = useNovo()
  const dias = mes ? diasDoMes(mes) : Array.from({ length: SEMANAS * 7 }, (_, i) => somaDias(dataDeHoje, i - dataDeHoje.getDay()))
  const { dados, falhou, recarrega, trocando } = useBusca<DadosAgenda>(`/eventos/banda/${bandaId}?de=${chave(dias[0])}&ate=${chave(dias.at(-1)!)}`, true)

  // Data reservada em uma negociação: só quem negocia vê
  const { pode } = useBanda()
  const { dados: negociacoes } = useBusca<Negociacao[]>(pode('negociacoes') ? `/negociacoes/banda/${bandaId}` : null)
  const reservas = negociacoes?.filter(seguraData) ?? []
  // O contratante e o cachê vêm da negociação que virou o show. Só para quem também vê o financeiro
  const { esconde } = useEscondido()
  const negocioDo = (evento: Evento) => {
    const n = pode('financeiro') && negociacoes?.find((x) => x.eventoId === evento.id)
    return n ? [n.contratante, n.valor !== null && esconde(reais(n.valor, idioma))].filter(Boolean).join(' · ') : undefined
  }

  const lista = vista === 'lista'
  const dia = lista ? '' : escolhido
  const feriado = dia && feriadoDe(dia)
  // Sem dia nem mês escolhido, a lista é a do que vem pela frente
  const vindo = lista || (!mes && !dia)
  const { dados: proximos } = useBusca<DadosAgenda>(vindo ? `/eventos/banda/${bandaId}?de=${hoje}&ate=${chave(somaDias(dataDeHoje, DIAS_A_FRENTE[vista]))}` : null, true)
  const eventos = vindo
    ? proximos?.eventos.filter((e) => e.fim > momento).slice(0, lista ? undefined : MOSTRA)
    : trocando ? undefined : dados?.eventos.filter((e) => (dia ? diaDe(e.inicio) === dia : e.inicio.startsWith(chave(mes!).slice(0, 7))))

  const reservadas = reservas.filter((r) => (dia ? r.dia === dia : vindo ? r.dia! >= hoje : r.dia!.startsWith(chave(mes!).slice(0, 7))))
    .sort((a, b) => a.dia!.localeCompare(b.dia!))

  const sabado = chave(somaDias(dataDeHoje, 6 - dataDeHoje.getDay()))
  const grupos = new Map<string, Evento[]>()
  for (const e of eventos ?? []) {
    const data = new Date(e.inicio)
    const nome = !vindo ? '' : diaDe(e.inicio) <= sabado ? t.agenda.estaSemana
      : new Intl.DateTimeFormat(idioma, { month: 'long', ...(data.getFullYear() !== dataDeHoje.getFullYear() && { year: 'numeric' }) }).format(data)
    grupos.set(nome, [...(grupos.get(nome) ?? []), e])
  }

  const mudaMes = (passo: number) => {
    const base = mes ?? dataDeHoje
    // Voltar a partir de hoje mostra primeiro o mês de hoje inteiro
    setMes(passo ? new Date(base.getFullYear(), base.getMonth() + (mes || passo > 0 ? passo : 0), 1) : undefined)
    setEscolhido('')
  }
  const escolhe = (novoDia: string) => {
    if (novoDia === escolhido) return setEscolhido('')
    setEscolhido(novoDia)
    // Dia livre pela frente: já abre para marcar
    if (dados?.podeEditar && !trocando && novoDia >= hoje && !dados.eventos.some((e) => diaDe(e.inicio) === novoDia) && !reservas.some((r) => r.dia === novoDia)) setFormulario({ dia: novoDia })
  }

  // Pela banda, sem esperar a agenda: o botão chegando depois empurraria a tela
  const marcar = pode('agenda') && (
    <button className={estiloBotao} onClick={() => setFormulario({ dia: dia || (mes && chave(mes) > hoje ? chave(mes) : hoje) })}>
      <Plus size={20} /> {t.agenda.marcar}
    </button>
  )

  return (
    <>
      <Titulo texto={t.agenda.titulo}>
        <button className={`${estiloContorno} max-xl:!px-3.5`} title={t.config.calendario} onClick={() => setConectando(true)}>
          <Google /> <span className="max-xl:sr-only">{t.config.calendario}</span>
        </button>
        {marcar}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      <Escolha
        className="mb-3 w-fit bg-aba"
        rotulo={t.agenda.vista}
        atual={vista}
        opcoes={[['mes', t.agenda.vistas.mes, CalendarDays], ['lista', t.agenda.vistas.lista, List]]}
        aoEscolher={(nova) => {
          localStorage.setItem('agenda', nova)
          setVista(nova)
        }}
      />
      {!lista && (
        <Mes
          grande
          mes={mes}
          dias={dias}
          hoje={hoje}
          escolhido={escolhido}
          eventos={dados?.eventos ?? []}
          reservas={reservas}
          aoEscolher={escolhe}
          aoMudar={mudaMes}
          aoSoltar={(id, novoDia) => {
            const evento = dados?.podeEditar && dados.eventos.find((e) => e.id === id)
            if (evento) setFormulario({ evento, dia: novoDia })
          }}
        />
      )}
      <div className={`${lista ? 'mt-5' : 'mt-8'} mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3`}>
        <h2 className="text-2xl">{dia ? [diaPorExtenso(dia, idioma), feriado && t.agenda.feriados[feriado]].filter(Boolean).join(' · ') : vindo ? t.agenda.proximos : t.agenda.doMes}</h2>
        {dia && <button className={`${estiloLeve} bg-aba`} onClick={() => setEscolhido('')}>{t.agenda.mesTodo}</button>}
      </div>
      {!eventos && !falhou && <Carregando quantos={2} />}
      <div className="grid grid-cols-1 gap-5">
        {[...grupos].map(([nome, doGrupo]) => (
          <section key={nome}>
            {nome && <h3 className="mb-2 pl-1 text-base !font-semibold !tracking-normal text-suave first-letter:uppercase">{nome}</h3>}
            <ul className="divide-y divide-linha overflow-hidden rounded-xl bg-aba">
              {doGrupo.map((e) => <Linha key={e.id} evento={e} passou={e.fim <= momento} negocio={negocioDo(e)} />)}
            </ul>
          </section>
        ))}
      </div>
      {eventos && reservadas.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 pl-1 text-base !font-semibold !tracking-normal text-suave">{t.negociacoes.reservas}</h3>
          <ul className="divide-y divide-linha overflow-hidden rounded-xl bg-aba">
            {reservadas.map((r) => (
              <li key={r.id}>
                <Link className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-tinta/5 sm:px-5" to={`/negociacoes?negocio=${r.id}`}>
                  <CalendarClock size={20} className="shrink-0 text-suave" /> <span className="min-w-0"><b className="break-words">{r.titulo}</b> <span className="block text-[15px] text-suave">{diaPorExtenso(r.dia!, idioma)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {eventos?.length === 0 && !reservadas.length && <Vazio Icone={CalendarDays} texto={t.agenda.vazio}>{marcar}</Vazio>}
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
      {conectando && <JanelaCalendario aoFechar={() => setConectando(false)} />}
    </>
  )
}
