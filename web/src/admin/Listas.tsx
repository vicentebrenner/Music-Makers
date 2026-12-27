import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { Monitor, Smartphone, SearchX } from 'lucide-react'
import { useDeferredValue, useState, type ReactNode } from 'react'
import { agora, diaDe } from '../agenda/datas'
import { api } from '../api/cliente'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloCampo } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { numero } from './numero'

type Conta = {
  id: number
  nome: string
  email: string
  tipo: 'GESTOR' | 'MUSICO'
  confirmada: boolean
  cadastro: string
  ultimoAcesso: string | null
  celular: boolean
  computador: boolean
  instalado: boolean
  bandas: string[]
}
type Banda = {
  id: number
  nome: string
  cidade: string | null
  estado: string | null
  criadaEm: string | null
  ultimaMudanca: string | null
  integrantes: number
  eventos: number
  musicas: number
  lancamentos: number
  vagas: number
}

const data = (dia: string) => diaDe(dia).split('-').reverse().join('/')
const dataDe = (instante: string) => data(agora(instante))
const conta = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`

export function Usuarios() {
  return (
    <Lista<Conta> titulo="Usuários" descricao="Quem abriu o app por último aparece primeiro." caminho="/usuarios" buscar="Buscar por nome ou e-mail">
      {(c) => (
        <>
          <div className="min-w-0">
            <p className="break-words"><b>{c.nome}</b> <span className="text-suave">· {c.tipo === 'GESTOR' ? 'Gestor' : 'Músico'}</span></p>
            <p className="text-[15px] break-all text-suave">{c.email}</p>
            {c.bandas.length > 0 && <p className="mt-1 text-[15px] break-words">{c.bandas.join(', ')}</p>}
            {!c.confirmada && <p className="mt-2 inline-block rounded-full bg-erro px-3 py-0.5 text-[15px] font-semibold text-erro-tinta">E-mail sem confirmar</p>}
          </div>
          <Datas>
            <p>{c.ultimoAcesso ? <>Último acesso em <b className="text-tinta">{data(c.ultimoAcesso)}</b></> : 'Nenhum acesso contado'}</p>
            <p>Conta de {data(c.cadastro)}</p>
            <p className="mt-1 flex flex-wrap gap-x-3 md:justify-end">
              {c.celular && <span className="inline-flex items-center gap-1"><Smartphone size={16} aria-hidden="true" /> Celular</span>}
              {c.computador && <span className="inline-flex items-center gap-1"><Monitor size={16} aria-hidden="true" /> Computador</span>}
              {c.instalado && <span>App instalado</span>}
            </p>
          </Datas>
        </>
      )}
    </Lista>
  )
}

export function Bandas() {
  return (
    <Lista<Banda> titulo="Bandas" descricao="Só quantidades: o conteúdo é da banda." caminho="/bandas" buscar="Buscar por nome ou cidade">
      {(b) => (
        <>
          <div className="min-w-0">
            <p className="break-words"><b>{b.nome}</b> {b.cidade && <span className="text-suave">· {[b.cidade, b.estado].filter(Boolean).join(', ')}</span>}</p>
            <p className="mt-1 text-[15px]">
              {[
                conta(b.integrantes, 'integrante', 'integrantes'),
                conta(b.eventos, 'evento', 'eventos'),
                conta(b.musicas, 'música', 'músicas'),
                conta(b.lancamentos, 'lançamento', 'lançamentos'),
                conta(b.vagas, 'vaga', 'vagas'),
              ].join(' · ')}
            </p>
          </div>
          <Datas>
            <p>{b.ultimaMudanca ? <>Última mudança em <b className="text-tinta">{dataDe(b.ultimaMudanca)}</b></> : 'Nenhuma mudança em 6 meses'}</p>
            {b.criadaEm && <p>Criada em {dataDe(b.criadaEm)}</p>}
          </Datas>
        </>
      )}
    </Lista>
  )
}

const Datas = ({ children }: { children: ReactNode }) => <div className="text-[15px] text-suave max-md:mt-2 md:shrink-0 md:text-right">{children}</div>

type Props<T> = { titulo: string; descricao: string; caminho: string; buscar: string; children: (item: T) => ReactNode }

function Lista<T extends { id: number }>({ titulo, descricao, caminho, buscar, children }: Props<T>) {
  const [texto, setTexto] = useState('')
  const busca = useDeferredValue(texto)
  const { data: paginas, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: [caminho, busca],
    queryFn: ({ pageParam }) => api<{ itens: T[]; temMais: boolean }>('GET', `${caminho}?${new URLSearchParams({ busca, pagina: String(pageParam) })}`),
    initialPageParam: 0,
    getNextPageParam: (ultima, todas) => (ultima.temMais ? todas.length : undefined),
    placeholderData: keepPreviousData,
  })
  const itens = paginas?.pages.flatMap((p) => p.itens)
  return (
    <>
      <Titulo texto={titulo} descricao={descricao} />
      <input type="search" aria-label={buscar} placeholder={buscar} className={`${estiloCampo} mb-4`} value={texto} onChange={(e) => setTexto(e.target.value)} />
      {isError && <Falha tentar={() => void refetch()} />}
      {!itens && !isError && <Carregando className="" />}
      {itens?.length === 0 && <Vazio Icone={SearchX} texto="Nada encontrado." />}
      {itens && itens.length > 0 && (
        <ul className="rounded-[28px] bg-aba px-4 sm:px-5">
          {itens.map((item) => <li key={item.id} className="border-t-2 border-fundo py-4 first:border-0 md:flex md:justify-between md:gap-6">{children(item)}</li>)}
        </ul>
      )}
      {hasNextPage && <button className={`${estiloBotao} mt-6`} disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>Mostrar mais</button>}
    </>
  )
}
