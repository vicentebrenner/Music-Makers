import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { Megaphone, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type Vaga } from '../api/cliente'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Campo } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Opcoes, type Item } from '../componentes/Opcoes'
import { emItens, estados, instrumentos, niveis } from '../perfil/listas'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { AvisaVagas } from './AvisaVagas'
import { CartaoVaga } from './CartaoVaga'

const vazio = { instrumento: '', estado: '', cidade: '', nivel: '', estilo: '', pagamento: '' }
const TODOS = 'TODOS'

export function Procurar() {
  const { t, idioma } = usePreferencias()
  const [campos, setCampos] = useState(vazio)
  const [filtros, setFiltros] = useState(vazio)
  useEffect(() => {
    const espera = setTimeout(() => setFiltros(campos), 350)
    return () => clearTimeout(espera)
  }, [campos])

  const { data, isError, isPaused, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isPlaceholderData } = useInfiniteQuery({
    queryKey: ['/vagas', filtros],
    queryFn: ({ pageParam }) => api<{ vagas: Vaga[]; temMais: boolean }>('GET', `/vagas?${new URLSearchParams({ ...filtros, pagina: String(pageParam) })}`),
    initialPageParam: 0,
    getNextPageParam: (ultima, todas) => (ultima.temMais ? todas.length : undefined),
    placeholderData: keepPreviousData,
  })
  // Vaga publicada entre uma página e outra empurra a lista e pode repetir
  const vagas = data && [...new Map(data.pages.flatMap((p) => p.vagas).map((v) => [v.id, v])).values()]
  const falhou = isError || (isPaused && !data)
  const [aberto, setAberto] = useState(false)
  const quantos = Object.values(campos).filter(Boolean).length
  const filtrado = Object.values(filtros).some(Boolean)

  const lista = (nome: 'instrumento' | 'nivel' | 'estado' | 'pagamento', rotulo: string, todos: string, itens: Item[]) => (
    <Opcoes rotulo={rotulo} valor={campos[nome] || TODOS} aoMudar={(novo) => setCampos({ ...campos, [nome]: novo === TODOS ? '' : novo })} itens={[{ valor: TODOS, nome: todos }, ...itens]} />
  )
  const texto = (nome: 'cidade' | 'estilo', rotulo: string) => <Campo rotulo={rotulo} type="search" required={false} value={campos[nome]} onChange={(e) => setCampos({ ...campos, [nome]: e.target.value })} />
  const todosOsCampos = (
    <>
      {lista('instrumento', t.vagas.instrumento, t.vagas.todos, emItens(instrumentos, idioma))}
      {lista('estado', t.perfil.estado, t.vagas.todos, estados)}
      {texto('cidade', t.perfil.cidade)}
      {lista('nivel', t.perfil.nivel, t.vagas.todos, emItens(niveis, idioma))}
      {texto('estilo', t.vagas.estilo)}
      {lista('pagamento', t.vagas.pagamento, t.vagas.todos, Object.entries(t.vagas.pagamentos).map(([valor, nome]) => ({ valor, nome })))}
    </>
  )

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end gap-3">
        {(filtrado || isPlaceholderData || Boolean(vagas?.length)) && (
          <div role="search" className="contents">
            <div className="grid min-w-0 flex-1 basis-full grid-cols-3 gap-3 max-lg:hidden xl:grid-cols-6">{todosOsCampos}</div>
            <button className="flex min-h-13 items-center gap-2 rounded-lg bg-aba px-4 font-bold whitespace-nowrap lg:hidden" onClick={() => setAberto(true)}><SlidersHorizontal size={18} /> {t.vagas.filtros}{quantos > 0 && ` (${quantos})`}</button>
          </div>
        )}
        <AvisaVagas />
      </div>
      {aberto && (
        <Janela titulo={t.vagas.filtros} aoFechar={() => setAberto(false)}>
          <div className="grid gap-4">
            {todosOsCampos}
            <button className={`${estiloBotao} justify-center`} onClick={() => setAberto(false)}>{t.show.pronto}</button>
          </div>
        </Janela>
      )}
      {falhou && <Falha tentar={() => void refetch()} />}
      {!vagas && !falhou && <Carregando />}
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
