import { ChevronDown, ChevronRight, MapPin, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import type { Evento } from '../api/cliente'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Inicial } from '../componentes/Inicial'
import { usePreferencias } from '../preferencias/contexto'
import { diaPorExtenso, hora, nomeDoEvento } from './datas'
import { cores } from './estilos'
import { Presenca } from './Presenca'

type Props = { evento: Evento; passou: boolean; podeEditar: boolean; naPagina?: boolean; aoEditar: () => void; aoExcluir: () => void }

export function Cartao({ evento, passou, podeEditar, naPagina, aoEditar, aoExcluir }: Props) {
  const { t, idioma } = usePreferencias()
  const nome = nomeDoEvento(evento, t)

  return (
    <article
      draggable={podeEditar && !naPagina}
      className={`surge rounded-[28px] bg-aba p-5 ${podeEditar && !naPagina ? 'lg:cursor-grab' : ''}`}
      onDragStart={(e) => e.dataTransfer.setData('text', String(evento.id))}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-suave">
            <i className={`size-2.5 shrink-0 rounded-full ${cores[evento.tipo]}`} />
            {evento.titulo && `${t.agenda.tipos[evento.tipo]} · `}
            {diaPorExtenso(evento.inicio, idioma)}
          </p>
          <h2 className="mt-2 text-2xl break-words">{naPagina ? nome : <Link className="hover:underline" to={`/agenda/${evento.id}`}>{nome}</Link>}</h2>
          <p className="mt-2">{hora(evento.inicio, idioma)} – {hora(evento.fim, idioma)}</p>
          {evento.local && (
            <p className="mt-1 flex items-start gap-1.5">
              <MapPin size={18} className="mt-1 shrink-0" />
              <span className="min-w-0 break-words">{evento.local}</span>
            </p>
          )}
        </div>
        {podeEditar && (
          <div className="flex">
            <BotaoIcone nome={t.agenda.editar} alvo={nome} Icone={Pencil} aoClicar={aoEditar} />
            <BotaoIcone nome={t.agenda.excluir} alvo={nome} Icone={Trash2} aoClicar={aoExcluir} />
          </div>
        )}
      </div>
      {evento.descricao && <p className="mt-3 text-wrap break-words whitespace-pre-line text-suave">{evento.descricao}</p>}
      {!passou && <div className="my-4"><Presenca evento={evento} className="bg-fundo" /></div>}
      {evento.pessoas ? (
        <details className="group mt-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 font-semibold [&::-webkit-details-marker]:hidden">
            <span className="flex -space-x-2 empty:hidden">
              {evento.pessoas.filter((p) => p.resposta === 'VOU').slice(0, 5).map((p, i) => <Inicial key={i} nome={p.nome} foto={p.foto} className="size-9 text-[15px] ring-2 ring-aba" />)}
            </span>
            {evento.confirmados} {t.agenda.de} {evento.pessoas.length} {t.agenda.confirmados}
            <ChevronDown size={18} className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="grid grid-cols-1 gap-1.5 pt-1">
            {evento.pessoas.map(({ nome: pessoa, resposta }, i) => (
              <li key={i} className="flex justify-between gap-4">
                <span className="min-w-0 truncate">{pessoa}</span>
                <span className={`shrink-0 ${resposta ? 'font-bold' : 'text-suave'}`}>{resposta ? t.agenda.respostas[resposta] : t.agenda.semResposta}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p className="mt-3 font-semibold">{evento.confirmados} {t.agenda.confirmados}</p>
      )}
      {!naPagina && (
        <Link className="mt-1 inline-flex min-h-11 items-center gap-1 font-bold" to={`/agenda/${evento.id}`}>
          {evento.tipo === 'SHOW' ? t.show.setlistECache : t.show.setlist} <ChevronRight size={18} />
        </Link>
      )}
    </article>
  )
}
