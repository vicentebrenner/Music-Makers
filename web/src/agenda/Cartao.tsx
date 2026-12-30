import { DoorOpen, MapPin, Pencil, SlidersVertical, Trash2 } from 'lucide-react'
import type { Evento } from '../api/cliente'
import { Acoes } from '../componentes/Acoes'
import { DiaMes } from '../componentes/DiaMes'
import { Foto } from '../componentes/Foto'
import { usePreferencias } from '../preferencias/contexto'
import { Cobrar } from './Cobrar'
import { Confirmados } from './Confirmados'
import { diaDaSemana, diaPorExtenso, hora, horario, nomeDoEvento } from './datas'
import { cores } from './estilos'
import { Presenca } from './Presenca'

type Props = { evento: Evento; passou: boolean; podeEditar: boolean; aoEditar: () => void; aoExcluir: () => void }

// Tudo do compromisso, na página dele
export function Cartao({ evento, passou, podeEditar, aoEditar, aoExcluir }: Props) {
  const { t, idioma } = usePreferencias()
  return (
    <article className="surge flex min-w-0 flex-col rounded-xl bg-aba p-5">
      <div className="flex items-start gap-4">
        <DiaMes data={evento.inicio} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className="flex min-w-0 flex-1 items-baseline gap-2 text-[15px] text-suave">
              <i className={`size-2.5 shrink-0 rounded-full ${cores[evento.tipo]}`} />
              {/* O quadradinho já mostra o dia e o mês */}
              <span>
                {t.agenda.tipos[evento.tipo]} · <span className="sr-only">{diaPorExtenso(evento.inicio, idioma)}</span><span aria-hidden="true">{diaDaSemana(evento.inicio, idioma)}</span>
                <span className="sr-only">, </span><b className="block whitespace-nowrap text-tinta">{hora(evento.inicio, idioma)} – {hora(evento.fim, idioma)}</b>
              </span>
            </p>
            {podeEditar && <Acoes className="-my-2 -mr-2" alvo={nomeDoEvento(evento, t)} itens={[[t.agenda.editar, Pencil, aoEditar], [t.agenda.excluir, Trash2, aoExcluir]]} />}
          </div>
          {([[DoorOpen, t.agenda.chegada, evento.chegada], [SlidersVertical, t.agenda.passagem, evento.passagem]] as const).map(([Icone, nome, valor]) => valor && (
            <p key={nome} className="mt-1 flex items-start gap-1.5"><Icone size={18} className="mt-1 shrink-0" aria-hidden="true" /> <span>{nome} <b>{horario(valor, idioma)}</b></span></p>
          ))}
          {evento.local && (
            <a
              className="-mb-2.5 mt-[-0.375rem] flex items-start gap-1.5 py-2.5 hover:underline"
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
      <div className="pt-4"><Confirmados evento={evento} /></div>
      {evento.pessoas && (
        <ul className="mt-4 grid grid-cols-1 gap-2.5 border-t border-linha pt-4">
          {evento.pessoas.map(({ nome: pessoa, foto, resposta }, i) => (
            <li key={i} className="flex items-center gap-3">
              <Foto foto={foto} className="size-9" />
              <span className="min-w-0 flex-1 truncate">{pessoa}</span>
              <span className={`shrink-0 text-[15px] ${resposta ? 'font-bold' : 'text-suave'} ${resposta === 'VOU' ? 'text-entrada' : ''}`}>{resposta ? t.agenda.respostas[resposta] : t.agenda.semResposta}</span>
            </li>
          ))}
        </ul>
      )}
      {podeEditar && !passou && <div className="mt-4 empty:hidden"><Cobrar evento={evento} /></div>}
    </article>
  )
}
