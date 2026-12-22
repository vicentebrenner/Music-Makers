import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { Megaphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type Vaga } from '../api/cliente'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Campo, Opcoes } from '../componentes/Formulario'
import { instrumentos, niveis, noIdioma } from '../perfil/listas'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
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

  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['/vagas', filtros],
    queryFn: ({ pageParam }) => api<{ vagas: Vaga[]; temMais: boolean }>('GET', `/vagas?${new URLSearchParams({ ...filtros, pagina: String(pageParam) })}`),
    initialPageParam: 0,
    getNextPageParam: (ultima, todas) => (ultima.temMais ? todas.length : undefined),
    placeholderData: keepPreviousData,
  })
  // Vaga publicada entre uma página e outra empurra a lista e pode repetir
  const vagas = data && [...new Map(data.pages.flatMap((p) => p.vagas).map((v) => [v.id, v])).values()]
  const filtrado = Object.values(filtros).some(Boolean)

  const lista = (nome: 'instrumento' | 'nivel', rotulo: string, todos: string, opcoes: Record<string, string>) => (
    <Opcoes rotulo={rotulo} value={campos[nome] || TODOS} onChange={(e) => setCampos({ ...campos, [nome]: e.target.value === TODOS ? '' : e.target.value })}>
      <option value={TODOS}>{todos}</option>
      {Object.keys(opcoes).map((o) => <option key={o} value={o}>{noIdioma(o, opcoes, idioma)}</option>)}
    </Opcoes>
  )

  return (
    <>
      <div role="search" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {lista('instrumento', t.vagas.instrumento, t.vagas.todos, instrumentos)}
        {lista('nivel', t.perfil.nivel, t.vagas.todos, niveis)}
        <Campo rotulo={t.perfil.cidade} type="search" required={false} value={campos.cidade} onChange={(e) => setCampos({ ...campos, cidade: e.target.value })} />
        <Campo rotulo={t.perfil.estilo} type="search" required={false} value={campos.estilo} onChange={(e) => setCampos({ ...campos, estilo: e.target.value })} />
      </div>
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
