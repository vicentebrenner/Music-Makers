import { ArrowRightLeft, CalendarDays, CalendarX2, CircleArrowRight, Hourglass } from 'lucide-react'
import { agora, diaDe } from '../agenda/datas'
import type { Negociacao } from '../api/cliente'
import { reaisCurto } from '../caixa/dinheiro'
import { usePreferencias } from '../preferencias/contexto'
import { diasParado, type Etapa } from './etapas'
import { Mover } from './Mover'

type Props = { negociacao: Negociacao; esconde: (texto: string) => string; aoAbrir: () => void; aoMover: (etapa: Etapa) => void }

export function Cartao({ negociacao: n, esconde, aoAbrir, aoMover }: Props) {
  const { t, idioma } = usePreferencias()
  // "3 de jan.", para caber na coluna
  const curta = (dia: string) => new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'short' }).format(new Date(`${dia}T12:00`)).replace('.', '')
  const parado = diasParado(n)
  const atrasado = n.proximoEm !== null && n.proximoEm <= diaDe(agora())
  return (
    <li
      draggable
      className="surge relative grid min-w-0 gap-1.5 rounded-lg bg-aba p-3.5 text-[15px] transition-shadow hover:shadow-(--sombra) xl:cursor-grab xl:bg-fundo xl:p-3 [details_&]:xl:bg-aba"
      onDragStart={(e) => e.dataTransfer.setData('text', String(n.id))}
    >
      <h3 className="text-base leading-tight !font-bold !tracking-normal break-words"><button className="text-left wrap-anywhere after:absolute after:inset-0" onClick={aoAbrir}>{n.titulo}</button></h3>
      {n.contratante && <p className="break-words text-suave">{n.contratante}</p>}
      {n.motivo && <p className="text-suave">{t.negociacoes.motivos[n.motivo]}</p>}
      {n.dia && (
        <p className={`flex items-start gap-1.5 ${n.ocupada ? 'font-bold text-erro-tinta' : ''}`}>
          {n.ocupada ? <CalendarX2 size={16} className="mt-1 shrink-0" /> : <CalendarDays size={16} className="mt-1 shrink-0 text-suave" />}
          <span>{curta(n.dia)}{n.ocupada && ` · ${t.negociacoes.ocupada}`}</span>
        </p>
      )}
      {n.proximoPasso && (
        <p className="flex items-start gap-1.5">
          <CircleArrowRight size={16} className="mt-1 shrink-0 text-suave" />
          <span className="min-w-0 break-words">{n.proximoPasso}{n.proximoEm && <span className={atrasado ? 'font-bold' : 'text-suave'}> · {atrasado && n.proximoEm === diaDe(agora()) ? t.agenda.hoje.toLowerCase() : curta(n.proximoEm)}</span>}</span>
        </p>
      )}
      {parado > 0 && <p className={`flex items-center gap-1.5 ${parado >= 7 ? 'font-bold' : 'text-suave'}`}><Hourglass size={16} className="shrink-0" /> {t.negociacoes.parado} {parado} {parado === 1 ? t.negociacoes.dia : t.negociacoes.dias}</p>}
      <div className="-mr-2 -mb-2 flex min-h-11 items-center justify-between gap-2">
        <b className="tabular-nums">{n.valor !== null && esconde(reaisCurto(n.valor, idioma))}</b>
        <Mover negociacao={n} aoMover={aoMover} className="relative flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 font-bold transition-colors hover:bg-tinta/8">
          <ArrowRightLeft size={17} className="shrink-0" /> <span className="xl:sr-only">{t.negociacoes.mover}</span><span className="sr-only">: {n.titulo}</span>
        </Mover>
      </div>
    </li>
  )
}
