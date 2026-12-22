import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { Megaphone, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type Vaga } from '../api/cliente'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Campo, Opcoes } from '../componentes/Formulario'
import { instrumentos, niveis, noIdioma } from '../perfil/listas'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { AvisaVagas } from './AvisaVagas'
import { CartaoVaga } from './CartaoVaga'

const vazio = { instrumento: '', nivel: '', cidade: '', estilo: '' }
const TODOS = 'TODOS'

export function Procurar() {
  const { t, idioma } = usePreferencias()
  const [campos, setCampos] = useState(vazio)
  const [filtros, setFiltros] = useState(vazio)
  useEffect(() => {
    const espera = setTimeout(() => setFiltros(campos), 350)
    return () => clearTimeout(espera)
  }, [campos])

  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isPlaceholderData } = useInfiniteQuery({
    queryKey: ['/vagas', filtros],
    queryFn: ({ pageParam }) => api<{ vagas: Vaga[]; temMais: boolean }>('GET', `/vagas?${new URLSearchParams({ ...filtros, pagina: String(pageParam) })}`),
    initialPageParam: 0,
    getNextPageParam: (ultima, todas) => (ultima.temMais ? todas.length : undefined),
    placeholderData: keepPreviousData,
  })
  // Vaga publicada entre uma página e outra empurra a lista e pode repetir
  const vagas = data && [...new Map(data.pages.flatMap((p) => p.vagas).map((v) => [v.id, v])).values()]
  const [aberto, setAberto] = useState(false)
  const outros = [campos.nivel, campos.cidade, campos.estilo].filter(Boolean).length
  const filtrado = Object.values(filtros).some(Boolean)

  const lista = (nome: 'instrumento' | 'nivel', rotulo: string, todos: string, opcoes: Record<string, string>) => (
    <Opcoes rotulo={rotulo} value={campos[nome] || TODOS} onChange={(e) => setCampos({ ...campos, [nome]: e.target.value === TODOS ? '' : e.target.value })}>
      <option value={TODOS}>{todos}</option>
      {Object.keys(opcoes).map((o) => <option key={o} value={o}>{noIdioma(o, opcoes, idioma)}</option>)}
    </Opcoes>
  )

  return (
    <>
      <AvisaVagas />
      {(filtrado || isPlaceholderData || Boolean(vagas?.length)) && (
        <div role="search" className="mb-6 grid gap-3">
          <div className="grid max-w-xl grid-cols-[1fr_auto] items-end gap-3">
            {lista('instrumento', t.vagas.instrumento, t.vagas.todos, instrumentos)}
            <button aria-expanded={aberto} className="flex min-h-13 items-center gap-2 rounded-2xl bg-aba px-5 font-bold" onClick={() => setAberto(!aberto)}>
              <SlidersHorizontal size={18} /> {t.vagas.filtros}{outros > 0 && ` (${outros})`}
            </button>
          </div>
          {aberto && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {lista('nivel', t.perfil.nivel, t.vagas.todos, niveis)}
              <Campo rotulo={t.perfil.cidade} type="search" required={false} value={campos.cidade} onChange={(e) => setCampos({ ...campos, cidade: e.target.value })} />
              <Campo rotulo={t.perfil.estilo} type="search" required={false} value={campos.estilo} onChange={(e) => setCampos({ ...campos, estilo: e.target.value })} />
            </div>
          )}
        </div>
      )}
      {isError && <Falha tentar={() => void refetch()} />}
      {!vagas && !isError && <Carregando />}
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {vagas?.map((v) => <CartaoVaga key={v.id} vaga={v} />)}
      </ul>
      {vagas?.length === 0 && <Vazio Icone={Megaphone} texto={filtrado ? t.vagas.nada : t.vagas.nenhuma} />}
      {hasNextPage && (
        <button className={`${estiloBotao} mt-6 disabled:opacity-60`} disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>{t.vagas.mais}</button>
      )}
    </>
  )
}
