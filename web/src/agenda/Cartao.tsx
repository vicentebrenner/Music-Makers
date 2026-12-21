import { ChevronRight, MapPin, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api, ErroApi, type Evento, type Resposta } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { usePreferencias } from '../preferencias/contexto'
import { diaPorExtenso, hora, nomeDoEvento } from './datas'
import { cores, estiloIcone } from './estilos'

const respostas: Resposta[] = ['VOU', 'TALVEZ', 'NAO_VOU']

type Props = { evento: Evento; passou: boolean; podeEditar: boolean; naPagina?: boolean; aoEditar: () => void; aoExcluir: () => void }

export function Cartao({ evento, passou, podeEditar, naPagina, aoEditar, aoExcluir }: Props) {
  const { t, idioma } = usePreferencias()
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState<Resposta>()
  const nome = nomeDoEvento(evento, t)
  const marcada = enviando ?? evento.minhaResposta

  const responde = async (resposta: Resposta) => {
    setErro('')
    setEnviando(resposta)
    try {
      await api('PUT', `/eventos/${evento.id}/presenca`, { resposta })
      await memoria.invalidateQueries()
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    } finally {
      setEnviando(undefined)
    }
  }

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
            <button className={estiloIcone} aria-label={`${t.agenda.editar}: ${nome}`} onClick={aoEditar}><Pencil size={18} /></button>
            <button className={estiloIcone} aria-label={`${t.agenda.excluir}: ${nome}`} onClick={aoExcluir}><Trash2 size={18} /></button>
          </div>
        )}
      </div>
      {evento.descricao && <p className="mt-3 text-wrap break-words whitespace-pre-line text-suave">{evento.descricao}</p>}
      {!passou && (
        <div role="group" aria-label={t.agenda.responda} className="my-4 flex rounded-full bg-fundo p-1">
          {respostas.map((r) => (
            <button
              key={r}
              aria-pressed={marcada === r}
              className="min-h-11 flex-1 rounded-full px-2 font-bold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta"
              onClick={() => responde(r)}
            >
              {t.agenda.respostas[r]}
            </button>
          ))}
        </div>
      )}
      <Erro texto={erro} />
      {evento.pessoas ? (
        <details className="mt-1">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">
            {t.agenda.confirmados}: {evento.confirmados} / {evento.pessoas.length}
          </summary>
          <ul className="grid gap-1.5 pt-1">
            {evento.pessoas.map(({ nome: pessoa, resposta }, i) => (
              <li key={i} className="flex justify-between gap-4">
                <span className="min-w-0 truncate">{pessoa}</span>
                <span className={`shrink-0 ${resposta ? 'font-bold' : 'text-suave'}`}>{resposta ? t.agenda.respostas[resposta] : t.agenda.semResposta}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p className="mt-3 font-semibold">{t.agenda.confirmados}: {evento.confirmados}</p>
      )}
      {!naPagina && (
        <Link className="mt-1 inline-flex min-h-11 items-center gap-1 font-bold" to={`/agenda/${evento.id}`}>
          {evento.tipo === 'SHOW' ? t.show.setlistECache : t.show.setlist} <ChevronRight size={18} />
        </Link>
      )}
    </article>
  )
}
