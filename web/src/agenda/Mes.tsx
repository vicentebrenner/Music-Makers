import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import type { Evento } from '../api/cliente'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { estiloLeve } from '../componentes/estilos'
import { usePreferencias } from '../preferencias/contexto'
import { chave, diaDe, diaPorExtenso, nomeDoEvento } from './datas'
import { cores } from './estilos'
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
}

export function Mes({ mes, dias, hoje, escolhido, eventos, aoEscolher, aoMudar, aoSoltar }: Props) {
  const { t, idioma } = usePreferencias()
  const nome = new Intl.DateTimeFormat(idioma, { month: 'long', year: 'numeric' }).format(mes)
  const [aberto, setAberto] = useState(false)
  const referencia = escolhido || (hoje.startsWith(chave(mes).slice(0, 7)) ? hoje : chave(mes))
  const linha = Math.floor(dias.findIndex((d) => chave(d) === referencia) / 7)
  const feriados = dias.filter((d) => d.getMonth() === mes.getMonth()).flatMap((d) => {
    const feriado = feriadoDe(chave(d))
    return feriado ? [{ dia: d.getDate(), nome: t.agenda.feriados[feriado] }] : []
  })
  const semana = new Intl.DateTimeFormat(idioma, { weekday: 'narrow' })

  return (
    <section className="rounded-[32px] bg-aba p-4 sm:p-5 lg:sticky lg:top-10">
      <div className="mb-3 flex items-center">
        <h2 className="min-w-0 flex-1 pl-2 text-xl first-letter:uppercase max-[359px]:pl-0 max-[359px]:text-base">{nome}</h2>
        <button className={`${estiloLeve} mr-1 bg-fundo !px-4`} onClick={() => aoMudar(0)}>{t.agenda.hoje}</button>
        <BotaoIcone nome={t.agenda.mesAnterior} Icone={ChevronLeft} aoClicar={() => aoMudar(-1)} />
        <BotaoIcone nome={t.agenda.mesSeguinte} Icone={ChevronRight} aoClicar={() => aoMudar(1)} />
      </div>
      <div className="grid grid-cols-7 text-center">
        {dias.slice(0, 7).map((d) => (
          <span key={d.getDay()} className="pb-2 text-[13px] font-bold text-suave uppercase">{semana.format(d)}</span>
        ))}
        {dias.map((d, i) => {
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
              className={`group mx-auto grid aspect-square w-full max-w-12 content-center justify-items-center gap-1 rounded-2xl font-semibold transition-colors hover:bg-fundo aria-pressed:bg-botao aria-pressed:text-botao-tinta aria-[current=date]:ring-2 aria-[current=date]:ring-destaque aria-[current=date]:ring-inset ${d.getMonth() === mes.getMonth() ? '' : 'text-suave'} ${aberto || Math.floor(i / 7) === linha ? '' : 'max-lg:hidden'}`}
              onClick={() => aoEscolher(dia)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                aoSoltar(Number(e.dataTransfer.getData('text')), dia)
              }}
            >
              <span className={`leading-none ${feriado ? 'font-[850] text-(--show) group-aria-pressed:text-inherit' : ''}`}>{d.getDate()}</span>
              <span className="flex h-1.5 gap-0.5">
                {doDia.slice(0, 3).map((e) => (
                  <i key={e.id} className={`size-1.5 rounded-full ${cores[e.tipo]} group-aria-pressed:bg-botao-tinta`} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 text-[15px] text-suave">
        <ul className="flex gap-3">
          {(['ENSAIO', 'SHOW', 'OUTRO'] as const).map((tipo) => (
            <li key={tipo} className={`items-center gap-1.5 ${tipo === 'OUTRO' ? 'hidden lg:flex' : 'flex'}`}><i className={`size-2.5 rounded-full ${cores[tipo]}`} /> {t.agenda.tipos[tipo]}</li>
          ))}
        </ul>
        <button className="flex min-h-11 items-center gap-1 font-bold text-tinta lg:hidden" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
          {aberto ? t.agenda.verSemana : t.agenda.verMes} <ChevronDown size={18} className={`transition-transform ${aberto ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {feriados.length > 0 && (
        <ul aria-label={t.agenda.nomeFeriados} className="mt-2 grid gap-1 px-2 text-[15px] text-suave">
          {feriados.map((f) => <li key={f.dia}><b className="mr-1 inline-block min-w-5 text-(--show)">{f.dia}</b> {f.nome}</li>)}
        </ul>
      )}
    </section>
  )
}
