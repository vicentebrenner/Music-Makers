import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Evento } from '../api/cliente'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { estiloLeve } from '../componentes/estilos'
import { usePreferencias } from '../preferencias/contexto'
import { chave, diaDe, diaPorExtenso, nomeDoEvento } from './datas'
import { cores, nomes } from './estilos'
import { feriadoDe } from './feriados'

type Props = {
  mes: Date
  dias: Date[]
  hoje: string
  escolhido: string
  eventos: Evento[]
  aoEscolher: (dia: string) => void
  // Zero volta para o mês de hoje
  aoMudar: (passo: number) => void
  aoSoltar: (evento: number, dia: string) => void
  // Ocupa a largura toda: no computador, o nome do compromisso vai dentro do dia
  grande?: boolean
}

export function Mes({ mes, dias, hoje, escolhido, eventos, aoEscolher, aoMudar, aoSoltar, grande }: Props) {
  const { t, idioma } = usePreferencias()
  const nome = new Intl.DateTimeFormat(idioma, { month: 'long', year: 'numeric' }).format(mes)
  const feriados = dias.filter((d) => d.getMonth() === mes.getMonth()).flatMap((d) => {
    const feriado = feriadoDe(chave(d))
    return feriado ? [{ dia: d.getDate(), nome: t.agenda.feriados[feriado] }] : []
  })
  const [semana, semanaCurta] = (['narrow', 'short'] as const).map((weekday) => new Intl.DateTimeFormat(idioma, { weekday }))

  return (
    <section className={`rounded-[32px] bg-aba p-4 sm:p-5 ${grande ? '' : 'lg:sticky lg:top-10'}`}>
      <div className="mb-3 flex flex-wrap items-center">
        <h2 className="min-w-min flex-1 pl-2 text-xl first-letter:uppercase max-[359px]:pl-0 max-[359px]:text-base">{nome}</h2>
        <div className="ml-auto flex">
          <button className={`${estiloLeve} mr-1 bg-fundo !px-4`} onClick={() => aoMudar(0)}>{t.agenda.hoje}</button>
          <BotaoIcone nome={t.agenda.mesAnterior} Icone={ChevronLeft} aoClicar={() => aoMudar(-1)} />
          <BotaoIcone nome={t.agenda.mesSeguinte} Icone={ChevronRight} aoClicar={() => aoMudar(1)} />
        </div>
      </div>
      <div className="grid grid-cols-7 text-center">
        {dias.slice(0, 7).map((d) => (
          <span key={d.getDay()} className={`pb-2 text-[13px] font-bold text-suave uppercase ${grande ? 'lg:pl-3 lg:text-left' : ''}`}>
            <span className={grande ? 'lg:hidden' : ''}>{semana.format(d)}</span>
            {grande && <span className="max-lg:hidden">{semanaCurta.format(d).replace('.', '')}</span>}
          </span>
        ))}
        {dias.map((d) => {
          const dia = chave(d)
          const feriado = d.getMonth() === mes.getMonth() && feriados.find((f) => f.dia === d.getDate())?.nome
          const doDia = eventos.filter((e) => diaDe(e.inicio) === dia)
          return (
            <button
              key={dia}
              aria-pressed={dia === escolhido}
              aria-current={dia === hoje ? 'date' : undefined}
              aria-label={[diaPorExtenso(dia, idioma), feriado, ...doDia.map((e) => nomeDoEvento(e, t))].filter(Boolean).join(', ')}
              title={feriado || undefined}
              className={`group mx-auto grid aspect-square w-full max-w-12 content-center justify-items-center gap-1 rounded-2xl ${grande ? 'lg:m-0.5 lg:aspect-auto lg:h-24 lg:w-auto lg:max-w-none lg:content-start lg:justify-items-stretch lg:p-2 lg:text-left' : ''} font-semibold transition-colors hover:bg-fundo aria-pressed:bg-botao aria-pressed:text-botao-tinta aria-[current=date]:ring-2 aria-[current=date]:ring-destaque aria-[current=date]:ring-inset ${d.getMonth() === mes.getMonth() ? '' : 'text-suave'}`}
              onClick={() => aoEscolher(dia)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                aoSoltar(Number(e.dataTransfer.getData('text')), dia)
              }}
            >
              <span className={`leading-none ${feriado ? 'font-[850] text-(--show) group-aria-pressed:text-inherit' : ''}`}>{d.getDate()}</span>
              {grande && (
                <span className="grid gap-1 max-lg:hidden">
                  {doDia.slice(0, 2).map((e) => <span key={e.id} className={`truncate rounded-lg px-1.5 py-0.5 text-[13px] leading-tight font-bold ${nomes[e.tipo]}`}>{nomeDoEvento(e, t)}</span>)}
                  {doDia.length > 2 && <span className="px-1.5 text-[13px] leading-none">+{doDia.length - 2}</span>}
                </span>
              )}
              <span className={`flex h-1.5 gap-0.5 ${grande ? 'lg:hidden' : ''}`}>
                {doDia.slice(0, 3).map((e) => (
                  <i key={e.id} className={`size-1.5 rounded-full ${cores[e.tipo]} group-aria-pressed:bg-botao-tinta`} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 text-[15px] text-suave">
        <ul className="flex gap-3">
          {(['ENSAIO', 'SHOW', 'OUTRO'] as const).map((tipo) => (
            <li key={tipo} className="flex items-center gap-1.5"><i className={`size-2.5 rounded-full ${cores[tipo]}`} /> {t.agenda.tipos[tipo]}</li>
          ))}
        </ul>
        {feriados.length > 0 && (
          <div className="flex flex-wrap gap-x-2">
            <span>{feriados.length > 1 ? t.agenda.feriadosLegenda : t.agenda.feriado}:</span>
            <ul aria-label={t.agenda.nomeFeriados} className="flex flex-wrap gap-x-3">
              {feriados.map((f) => <li key={f.dia}><b className="text-(--show)">{f.dia}</b>, {f.nome}</li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
