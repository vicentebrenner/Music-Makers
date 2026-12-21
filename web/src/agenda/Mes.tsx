import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Evento } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { chave, diaDe, diaPorExtenso, nomeDoEvento } from './datas'
import { cores, estiloIcone } from './estilos'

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
}

export function Mes({ mes, dias, hoje, escolhido, eventos, aoEscolher, aoMudar, aoSoltar }: Props) {
  const { t, idioma } = usePreferencias()
  const nome = new Intl.DateTimeFormat(idioma, { month: 'long', year: 'numeric' }).format(mes)
  const semana = new Intl.DateTimeFormat(idioma, { weekday: 'narrow' })

  return (
    <section className="rounded-[32px] bg-aba p-4 sm:p-5 lg:sticky lg:top-10">
      <div className="mb-3 flex items-center">
        <h2 className="flex-1 pl-2 text-xl first-letter:uppercase">{nome}</h2>
        <button className="min-h-11 px-3 font-bold" onClick={() => aoMudar(0)}>{t.agenda.hoje}</button>
        <button className={estiloIcone} aria-label={t.agenda.mesAnterior} onClick={() => aoMudar(-1)}><ChevronLeft size={20} /></button>
        <button className={estiloIcone} aria-label={t.agenda.mesSeguinte} onClick={() => aoMudar(1)}><ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 text-center">
        {dias.slice(0, 7).map((d) => (
          <span key={d.getDay()} className="pb-2 text-[13px] font-bold text-suave uppercase">{semana.format(d)}</span>
        ))}
        {dias.map((d) => {
          const dia = chave(d)
          const doDia = eventos.filter((e) => diaDe(e.inicio) === dia)
          return (
            <button
              key={dia}
              aria-pressed={dia === escolhido}
              aria-current={dia === hoje ? 'date' : undefined}
              aria-label={[diaPorExtenso(dia, idioma), ...doDia.map((e) => nomeDoEvento(e, t))].join(', ')}
              className={`group mx-auto grid aspect-square w-full max-w-12 content-center justify-items-center gap-1 rounded-2xl font-semibold transition-colors hover:bg-fundo aria-pressed:bg-botao aria-pressed:text-botao-tinta aria-[current=date]:ring-2 aria-[current=date]:ring-destaque aria-[current=date]:ring-inset ${d.getMonth() === mes.getMonth() ? '' : 'text-suave opacity-60'}`}
              onClick={() => aoEscolher(dia)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                aoSoltar(Number(e.dataTransfer.getData('text')), dia)
              }}
            >
              <span className="leading-none">{d.getDate()}</span>
              <span className="flex h-1.5 gap-0.5">
                {doDia.slice(0, 3).map((e) => (
                  <i key={e.id} className={`size-1.5 rounded-full ${cores[e.tipo]} group-aria-pressed:bg-botao-tinta`} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
