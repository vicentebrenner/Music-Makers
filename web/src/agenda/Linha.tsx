import { Link } from 'react-router'
import type { Evento } from '../api/cliente'
import { DiaMes } from '../componentes/DiaMes'
import { usePreferencias } from '../preferencias/contexto'
import { diaDaSemana, diaPorExtenso, hora, nomeDoEvento } from './datas'

// Um compromisso por linha. O resto fica dentro dele
export function Linha({ evento, passou, negocio }: { evento: Evento; passou?: boolean; negocio?: string }) {
  const { t, idioma } = usePreferencias()
  const { minhaResposta, confirmados, pessoas } = evento
  const quando = [evento.titulo && t.agenda.tipos[evento.tipo], hora(evento.inicio, idioma)].filter(Boolean).join(' · ')
  return (
    <li className="relative flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-tinta/5 sm:gap-4 sm:px-5">
      <DiaMes data={evento.inicio} />
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-tight font-bold break-words"><Link className="after:absolute after:inset-0" to={`/agenda/${evento.id}`}>{nomeDoEvento(evento, t)}</Link></h3>
        <p className="mt-0.5 text-[15px] break-words text-suave"><span className="sr-only">{diaPorExtenso(evento.inicio, idioma)}, </span><span aria-hidden="true">{diaDaSemana(evento.inicio, idioma)} · </span>{quando}{evento.local && <span className="max-sm:block"><span className="max-sm:sr-only"> · </span>{evento.local}</span>}</p>
        {negocio && <p className="text-[15px] break-words text-suave">{negocio}</p>}
      </div>
      <div className="shrink-0 text-right text-[15px]">
        {(minhaResposta || !passou) && <b className={`block ${minhaResposta === 'VOU' ? 'text-entrada' : minhaResposta ? 'text-suave' : 'underline'}`}>{minhaResposta ? t.agenda.minhas[minhaResposta] : t.agenda.responder}</b>}
        <span className="text-suave">{confirmados} {pessoas ? <>{t.agenda.de} {pessoas.length}<span className="sr-only"> {t.agenda.confirmados}</span></> : confirmados === 1 ? t.agenda.vai : t.agenda.vao}</span>
      </div>
    </li>
  )
}
