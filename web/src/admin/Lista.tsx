import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { SearchX } from 'lucide-react'
import { useDeferredValue, useState, type ReactNode } from 'react'
import { api } from '../api/cliente'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloCampo } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Opcoes } from '../componentes/Opcoes'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'

export const Datas = ({ children }: { children: ReactNode }) => <div className="text-[15px] text-suave max-md:mt-2 md:shrink-0 md:text-right">{children}</div>

// Em cada lista, a primeira opção é a que já vem escolhida
type Opcao = [valor: string, nome: string, detalhe?: string]
const emItens = (opcoes: Opcao[]) => opcoes.map(([valor, nome, detalhe]) => ({ valor, nome, detalhe }))

type Props<T> = { titulo: string; descricao: string; caminho: string; buscar: string; mostrar: Opcao[]; ordens?: Opcao[]; acoes?: ReactNode; ajuda?: ReactNode; children: (item: T) => ReactNode }

export function Lista<T extends { id: number; tipo?: string }>({ titulo, descricao, caminho, buscar, mostrar, ordens, acoes, ajuda, children }: Props<T>) {
  const [texto, setTexto] = useState('')
  const [filtro, setFiltro] = useState(mostrar[0][0])
  const [ordem, setOrdem] = useState(ordens?.[0][0])
  const busca = useDeferredValue(texto)
  const { data: paginas, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: [caminho, busca, filtro, ordem],
    queryFn: ({ pageParam }) => api<{ itens: T[]; temMais: boolean }>('GET', `${caminho}?${new URLSearchParams({ busca, mostrar: filtro, ...(ordem && { ordem }), pagina: String(pageParam) })}`),
    initialPageParam: 0,
    getNextPageParam: (ultima, todas) => (ultima.temMais ? todas.length : undefined),
    placeholderData: keepPreviousData,
  })
  const itens = paginas?.pages.flatMap((p) => p.itens)
  return (
    <>
      <Titulo texto={titulo} descricao={descricao}>{acoes}</Titulo>
      {ajuda}
      <input type="search" aria-label={buscar} placeholder={buscar} className={`${estiloCampo} mb-4`} value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="mb-6 grid grid-cols-2 gap-3 max-sm:[&_button]:gap-1 max-sm:[&_button]:px-3">
        <Opcoes rotulo="Mostrar" valor={filtro} aoMudar={setFiltro} itens={emItens(mostrar)} />
        {ordens && <Opcoes rotulo="Ordem" valor={ordem} aoMudar={setOrdem} itens={emItens(ordens)} />}
      </div>
      {isError && <Falha tentar={() => void refetch()} />}
      {!itens && !isError && <Carregando className="" />}
      {itens?.length === 0 && <Vazio Icone={SearchX} texto="Nada encontrado." />}
      {itens && itens.length > 0 && (
        <ul className="rounded-[28px] bg-aba px-4 sm:px-5">
          {itens.map((item) => <li key={`${item.tipo}${item.id}`} className="relative border-t-2 border-fundo py-4 first:border-0 md:flex md:justify-between md:gap-6">{children(item)}</li>)}
        </ul>
      )}
      {hasNextPage && <button className={`${estiloBotao} mt-6`} disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>Mostrar mais</button>}
    </>
  )
}
