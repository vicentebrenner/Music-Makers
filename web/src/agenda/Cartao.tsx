import { ListMusic, MapPin, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import type { Evento } from '../api/cliente'
import { Acoes } from '../componentes/Acoes'
import { DiaMes } from '../componentes/DiaMes'
import { estiloLeve } from '../componentes/estilos'
import { Foto } from '../componentes/Foto'
import { usePreferencias } from '../preferencias/contexto'
import { Confirmados } from './Confirmados'
import { diaDaSemana, diaPorExtenso, hora, nomeDoEvento } from './datas'
import { cores } from './estilos'
import { Cobrar } from './Cobrar'
import { Presenca } from './Presenca'

type Props = { evento: Evento; passou: boolean; podeEditar: boolean; naPagina?: boolean; aoEditar: () => void; aoExcluir: () => void }

export function Cartao({ evento, passou, podeEditar, naPagina, aoEditar, aoExcluir }: Props) {
  const { t, idioma } = usePreferencias()
  const nome = nomeDoEvento(evento, t)

  const quando = (
    <p className={`flex items-baseline gap-2 text-[15px] text-suave ${naPagina ? '' : 'mt-1.5'}`}>
      <i className={`size-2.5 shrink-0 rounded-full ${cores[evento.tipo]}`} />
      {/* O quadradinho já mostra o dia e o mês */}
      <span>
        {(evento.titulo || naPagina) && `${t.agenda.tipos[evento.tipo]} · `}
        <span className="sr-only">{diaPorExtenso(evento.inicio, idioma)}</span><span aria-hidden="true">{diaDaSemana(evento.inicio, idioma)}</span>
        {', '}<b className="whitespace-nowrap text-tinta">{hora(evento.inicio, idioma)} – {hora(evento.fim, idioma)}</b>
      </span>
    </p>
  )

  return (
    <article
      draggable={podeEditar && !naPagina}
      className={`surge flex min-w-0 flex-col rounded-xl bg-aba p-5 ${podeEditar && !naPagina ? 'lg:cursor-grab' : ''}`}
      onDragStart={(e) => e.dataTransfer.setData('text', String(evento.id))}
    >
      <div className="flex items-start gap-4">
        <DiaMes data={evento.inicio} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">{naPagina ? quando : <h2 className="text-2xl break-words"><Link className="hover:underline" to={`/agenda/${evento.id}`}>{nome}</Link></h2>}</div>
            {podeEditar && <Acoes className="-my-2 -mr-2" alvo={nome} itens={[[t.agenda.editar, Pencil, aoEditar], [t.agenda.excluir, Trash2, aoExcluir]]} />}
          </div>
          {!naPagina && quando}
          {evento.local && (
            <a
              className="mt-1 flex items-start gap-1.5 hover:underline"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(evento.local)}`}
              target="_blank"
              rel="noopener noreferrer"
              title={t.agenda.verNoMapa}
            >
              <MapPin size={18} className="mt-1 shrink-0" />
              <span className="min-w-0 break-words">{evento.local}<span className="sr-only">, {t.agenda.verNoMapa}</span></span>
            </a>
          )}
        </div>
      </div>
      {evento.descricao && <p className="mt-3 text-wrap break-words whitespace-pre-line text-suave">{evento.descricao}</p>}
      {!passou && <div className="mt-4"><Presenca evento={evento} className="bg-fundo" /></div>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <Confirmados evento={evento} />
        {!naPagina && (
          <Link className={`${estiloLeve} bg-fundo`} to={`/agenda/${evento.id}`}>
            <ListMusic size={18} /> <span>{t.show.setlist}{evento.musicas > 0 && <span>, {evento.musicas}<span className="max-sm:sr-only"> {evento.musicas === 1 ? t.show.musica : t.show.musicas}</span></span>}</span>
          </Link>
        )}
      </div>
      {naPagina && evento.pessoas && (
        <ul className="mt-4 grid grid-cols-1 gap-2.5 border-t-2 border-fundo pt-4">
          {evento.pessoas.map(({ nome: pessoa, foto, resposta }, i) => (
            <li key={i} className="flex items-center gap-3">
              <Foto foto={foto} className="size-9" />
              <span className="min-w-0 flex-1 truncate">{pessoa}</span>
              <span className={`shrink-0 text-[15px] ${resposta ? 'font-bold' : 'text-suave'} ${resposta === 'VOU' ? 'text-entrada' : ''}`}>{resposta ? t.agenda.respostas[resposta] : t.agenda.semResposta}</span>
            </li>
          ))}
        </ul>
      )}
      {naPagina && podeEditar && !passou && <div className="mt-4 empty:hidden"><Cobrar evento={evento} /></div>}
    </article>
  )
}
