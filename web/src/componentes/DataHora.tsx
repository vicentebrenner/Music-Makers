import { CalendarDays, ChevronLeft, ChevronRight, Clock, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { agora, chave, diaDe, diaPorExtenso, diasDoMes, horario } from '../agenda/datas'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoIcone } from './BotaoIcone'
import { estiloBotao, estiloCampo, estiloLeve } from './estilos'
import { Janela } from './Janela'

const estiloOpcao = 'min-h-11 rounded-lg bg-aba font-semibold tabular-nums transition-colors hover:bg-tinta/15 disabled:opacity-30 aria-pressed:bg-botao aria-pressed:text-botao-tinta'

type CampoProps = { rotulo: string; name?: string; valor: string; texto: string; Icone: LucideIcon; aoAbrir: () => void }

function CampoQueAbre({ rotulo, name, valor, texto, Icone, aoAbrir }: CampoProps) {
  return (
    <div className="min-w-0">
      <span className="mb-1.5 block font-semibold" aria-hidden="true">{rotulo}</span>
      <button type="button" aria-label={`${rotulo}: ${texto}`} className={`${estiloCampo} flex items-center justify-between gap-2 text-left`} onClick={aoAbrir}>
        <span className={`truncate ${valor ? '' : 'text-suave'}`}>{texto}</span>
        <Icone size={18} className="shrink-0 text-suave max-[350px]:hidden" />
      </button>
      {name && <input type="hidden" name={name} value={valor} />}
    </div>
  )
}

type DataProps = { rotulo: string; name?: string; inicial?: string | null; min?: string; max?: string; opcional?: boolean; aoMudar?: (dia: string) => void }

export function CampoData({ rotulo, name, inicial, min = '', max = '9999', opcional, aoMudar }: DataProps) {
  const { t, idioma } = usePreferencias()
  const [dia, setDia] = useState(inicial ?? '')
  // O mês à vista enquanto o calendário está aberto
  const [mes, setMes] = useState<Date>()
  const abre = () => {
    const base = new Date(`${dia || diaDe(agora())}T12:00`)
    setMes(new Date(base.getFullYear(), base.getMonth(), 1))
  }
  const escolhe = (novo: string) => {
    setDia(novo)
    aoMudar?.(novo)
    setMes(undefined)
  }
  const texto = dia ? new Intl.DateTimeFormat(idioma, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(`${dia}T12:00`)) : t.dataHora.escolher

  return (
    <>
      <CampoQueAbre rotulo={rotulo} name={name} valor={dia} texto={texto} Icone={CalendarDays} aoAbrir={abre} />
      {mes && (
        <Janela titulo={rotulo.replace(/ \(.*/, '')} aoFechar={() => setMes(undefined)}>
          <Calendario mes={mes} dia={dia} min={min} max={max} aoPassar={setMes} aoEscolher={escolhe} />
          {opcional && dia && <button type="button" className={`${estiloLeve} mt-4 w-full bg-aba`} onClick={() => escolhe('')}>{t.dataHora.semData}</button>}
        </Janela>
      )}
    </>
  )
}

type CalendarioProps = { mes: Date; dia: string; min: string; max: string; aoPassar: (mes: Date) => void; aoEscolher: (dia: string) => void }

function Calendario({ mes, dia, min, max, aoPassar, aoEscolher }: CalendarioProps) {
  const { t, idioma } = usePreferencias()
  const hoje = diaDe(agora())
  const dias = diasDoMes(mes)
  const semana = new Intl.DateTimeFormat(idioma, { weekday: 'narrow' })
  const passa = (passo: number) => aoPassar(new Date(mes.getFullYear(), mes.getMonth() + passo, 1))
  return (
    <>
      <div className="mb-3 flex items-center">
        <b className="flex-1 text-lg first-letter:uppercase">{new Intl.DateTimeFormat(idioma, { month: 'long', year: 'numeric' }).format(mes)}</b>
        <BotaoIcone nome={t.agenda.mesAnterior} Icone={ChevronLeft} className="hover:bg-aba" aoClicar={() => passa(-1)} />
        <BotaoIcone nome={t.agenda.mesSeguinte} Icone={ChevronRight} className="hover:bg-aba" aoClicar={() => passa(1)} />
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {dias.slice(0, 7).map((d) => <span key={d.getDay()} className="pb-1 text-[13px] font-bold text-suave uppercase">{semana.format(d)}</span>)}
        {dias.map((d) => {
          const valor = chave(d)
          return (
            <button
              key={valor}
              type="button"
              disabled={valor < min || valor > max}
              aria-pressed={valor === dia}
              aria-label={diaPorExtenso(valor, idioma)}
              className={`${estiloOpcao} ${valor === hoje ? 'ring-2 ring-marca ring-inset' : ''} ${d.getMonth() === mes.getMonth() ? '' : 'invisible'}`}
              onClick={() => aoEscolher(valor)}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
    </>
  )
}

type HoraProps = { rotulo: string; valor: string; opcional?: boolean; aoMudar: (hora: string) => void }

export function CampoHora({ rotulo, valor, opcional, aoMudar }: HoraProps) {
  const { t, idioma } = usePreferencias()
  const [aberto, setAberto] = useState(false)
  // Vazio, o primeiro toque já forma uma hora inteira. O minuto depois da hora fecha
  const [h, m] = (valor || ':').split(':')
  const numeros = (ate: number, passo: number) => Array.from({ length: ate / passo }, (_, i) => String(i * passo).padStart(2, '0'))

  return (
    <>
      <CampoQueAbre rotulo={rotulo} valor={valor} texto={valor ? horario(valor, idioma) : t.dataHora.opcional} Icone={Clock} aoAbrir={() => setAberto(true)} />
      {aberto && (
        <Janela titulo={`${rotulo.replace(/ \(.*/, '')} ${valor && horario(valor, idioma)}`} aoFechar={() => setAberto(false)}>
          <p className="mb-2 font-semibold">{t.dataHora.hora}</p>
          <div className="grid grid-cols-6 gap-1.5">
            {numeros(24, 1).map((n) => <button key={n} type="button" aria-pressed={n === h} className={estiloOpcao} onClick={() => aoMudar(`${n}:${m || '00'}`)}>{n}</button>)}
          </div>
          <p className="mt-5 mb-2 font-semibold">{t.dataHora.minutos}</p>
          <div className="grid grid-cols-6 gap-1.5">
            {numeros(60, 5).map((n) => <button key={n} type="button" aria-pressed={n === m} className={estiloOpcao} onClick={() => { aoMudar(`${h || '18'}:${n}`); if (h) setAberto(false) }}>{n}</button>)}
          </div>
          <button type="button" className={`${estiloBotao} mt-5 w-full justify-center`} onClick={() => setAberto(false)}>{t.show.pronto}</button>
          {opcional && valor && <button type="button" className={`${estiloLeve} mt-2 w-full bg-aba`} onClick={() => { aoMudar(''); setAberto(false) }}>{t.dataHora.semHora}</button>}
        </Janela>
      )}
    </>
  )
}
