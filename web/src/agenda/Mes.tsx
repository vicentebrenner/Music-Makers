import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Evento, Negociacao } from '../api/cliente'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { estiloLeve } from '../componentes/estilos'
import { usePreferencias } from '../preferencias/contexto'
import { chave, diaDe, diaPorExtenso, hora, nomeDoEvento } from './datas'
import { cores, nomes } from './estilos'
import { feriadoDe } from './feriados'

type Props = {
  // Sem mês, as semanas que vêm pela frente
  mes?: Date
  dias: Date[]
  hoje: string
  escolhido: string
  eventos: Evento[]
  reservas?: Negociacao[]
  aoEscolher: (dia: string) => void
  // Zero volta para hoje
  aoMudar: (passo: number) => void
  aoSoltar: (evento: number, dia: string) => void
  // Ocupa a largura toda: no computador, a hora e o nome do compromisso vão dentro do dia
  grande?: boolean
}

export function Mes({ mes, dias, hoje, escolhido, eventos, reservas = [], aoEscolher, aoMudar, aoSoltar, grande }: Props) {
  const { t, idioma } = usePreferencias()
  const mesEAno = new Intl.DateTimeFormat(idioma, { month: mes ? 'long' : 'short', year: 'numeric' })
  const nome = mes ? mesEAno.format(mes) : mesEAno.formatRange(dias[0], dias.at(-1)!).replaceAll('.', '')
  const noMes = (d: Date) => !mes || d.getMonth() === mes.getMonth()
  const feriados = dias.filter(noMes).flatMap((d) => {
    const feriado = feriadoDe(chave(d))
    return feriado ? [{ dia: chave(d), numero: d.getDate(), nome: t.agenda.feriados[feriado] }] : []
  })
  const [semana, semanaCurta, mesCurto] = [{ weekday: 'narrow' }, { weekday: 'short' }, { month: 'short' }].map((parte) => new Intl.DateTimeFormat(idioma, parte as Intl.DateTimeFormatOptions))

  return (
    <section className={`rounded-xl bg-aba p-3 sm:p-5 ${grande ? '' : 'lg:sticky lg:top-10'}`}>
      <div className="mb-3 flex flex-wrap items-center">
        <h2 className="min-w-min flex-1 pl-1 text-xl first-letter:uppercase max-[359px]:text-base">{nome}</h2>
        <div className="ml-auto flex">
          <button className={`${estiloLeve} mr-1 bg-fundo !px-4`} onClick={() => aoMudar(0)}>{t.agenda.hoje}</button>
          <BotaoIcone nome={t.agenda.mesAnterior} Icone={ChevronLeft} aoClicar={() => aoMudar(-1)} />
          <BotaoIcone nome={t.agenda.mesSeguinte} Icone={ChevronRight} aoClicar={() => aoMudar(1)} />
        </div>
      </div>
      <div className="grid grid-cols-7">
        {dias.slice(0, 7).map((d) => (
          <span key={d.getDay()} className={`pb-2 text-center text-[13px] font-bold text-suave uppercase ${grande ? 'lg:pl-2.5 lg:text-left' : ''}`}>
            <span className={grande ? 'lg:hidden' : ''}>{semana.format(d)}</span>
            {grande && <span className="max-lg:hidden">{semanaCurta.format(d).replace('.', '')}</span>}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-lg border-t border-l border-linha">
        {dias.map((d) => {
          const dia = chave(d)
          const feriado = feriados.find((f) => f.dia === dia)?.nome
          const doDia = eventos.filter((e) => diaDe(e.inicio) === dia)
          const reservados = reservas.filter((r) => r.dia === dia)
          const passou = dia < hoje
          const fimDeSemana = d.getDay() % 6 === 0
          return (
            <div
              key={dia}
              className={`relative flex min-w-0 flex-col items-center gap-1 border-r border-b border-linha py-1.5 ${grande ? 'h-15 lg:h-28 lg:items-stretch lg:p-1.5' : 'h-14'} ${fimDeSemana ? 'bg-tinta/4' : ''}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                aoSoltar(Number(e.dataTransfer.getData('text')), dia)
              }}
            >
              <button
                aria-pressed={dia === escolhido}
                aria-current={dia === hoje ? 'date' : undefined}
                aria-label={[diaPorExtenso(dia, idioma), feriado, ...doDia.map((e) => nomeDoEvento(e, t)), ...reservados.map((r) => `${t.negociacoes.reserva}: ${r.titulo}`)].filter(Boolean).join(', ')}
                title={feriado || undefined}
                className="absolute inset-0 transition-colors hover:bg-tinta/6 aria-pressed:bg-(--t-selo) aria-pressed:ring-2 aria-pressed:ring-marca aria-pressed:ring-inset"
                onClick={() => aoEscolher(dia)}
              />
              <span className={`pointer-events-none relative flex items-center gap-1.5 leading-none font-semibold ${passou || !noMes(d) ? 'text-suave' : ''}`}>
                <span className={`grid h-6.5 min-w-6.5 place-items-center rounded-md px-1 tabular-nums ${dia === hoje ? 'bg-botao font-extrabold text-botao-tinta' : feriado ? 'font-extrabold text-(--show)' : ''}`}>{d.getDate()}</span>
                {grande && !mes && d.getDate() === 1 && <span className="text-[13px] max-lg:hidden">{mesCurto.format(d).replace('.', '')}</span>}
              </span>
              {grande && (
                <span className="pointer-events-none relative grid gap-1 max-lg:hidden">
                  {doDia.slice(0, 2).map((e) => (
                    <Link
                      key={e.id}
                      to={`/agenda/${e.id}`}
                      className={`pointer-events-auto truncate rounded px-1.5 py-1 text-[13px] leading-tight font-bold hover:underline ${passou ? 'bg-tinta/10' : nomes[e.tipo]}`}
                      onDragStart={(evento) => evento.dataTransfer.setData('text', String(e.id))}
                    >
                      <span className="font-medium">{hora(e.inicio, idioma)}</span> {nomeDoEvento(e, t)}
                    </Link>
                  ))}
                  {doDia.length < 2 && reservados.slice(0, 1).map((r) => <Link key={r.id} to={`/negociacoes?negocio=${r.id}`} className="pointer-events-auto truncate rounded border border-dashed border-suave px-1.5 py-0.5 text-[13px] leading-tight font-bold hover:underline">{r.titulo}</Link>)}
                  {doDia.length > 2 && <span className="px-1.5 text-[13px] leading-none font-semibold">+{doDia.length - 2}</span>}
                </span>
              )}
              <span className={`pointer-events-none relative flex h-1.5 gap-0.5 ${grande ? 'lg:hidden' : ''}`}>
                {doDia.slice(0, 3).map((e) => <i key={e.id} className={`size-1.5 rounded-full ${cores[e.tipo]}`} />)}
                {reservados.length > 0 && <i className="size-1.5 rounded-full border border-dashed border-tinta" />}
              </span>
            </div>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[15px] text-suave">
        <ul className="flex flex-wrap gap-x-3">
          {(['ENSAIO', 'SHOW', 'OUTRO'] as const).map((tipo) => (
            <li key={tipo} className="flex items-center gap-1.5"><i className={`size-2.5 rounded-full ${cores[tipo]}`} /> {t.agenda.tipos[tipo]}</li>
          ))}
          {reservas.length > 0 && <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full border border-dashed border-tinta" /> {t.negociacoes.reserva}</li>}
        </ul>
        {feriados.length > 0 && (
          <div className="flex flex-wrap gap-x-2">
            <span>{feriados.length > 1 ? t.agenda.feriadosLegenda : t.agenda.feriado}:</span>
            <ul aria-label={t.agenda.nomeFeriados} className="flex flex-wrap gap-x-3">
              {feriados.map((f) => <li key={f.dia}><b className="text-(--show)">{f.numero}</b>, {f.nome}</li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
