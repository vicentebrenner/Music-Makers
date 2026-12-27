import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { agora, diaDe, diaPorExtenso, hora } from '../agenda/datas'
import { api, type PaginaDoHistorico, type Registro, type TelaDoHistorico } from '../api/cliente'
import { useBanda } from '../banda/contexto'
import { Carregando } from '../componentes/Carregando'
import { CampoData } from '../componentes/DataHora'
import { estiloBotao } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Opcoes } from '../componentes/Formulario'
import { Inicial } from '../componentes/Inicial'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { Voltar } from '../componentes/Voltar'
import { usePreferencias } from '../preferencias/contexto'
import { frase, mudancas } from './texto'

const TODOS = 'TODOS'

export function Historico() {
  const { t, idioma } = usePreferencias()
  const { banda } = useBanda()
  const [filtros, setFiltros] = useState({ tela: '', pessoa: '', dia: '' })
  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['/historico', banda?.banda.id, filtros],
    queryFn: ({ pageParam }) => {
      const parametros = Object.entries({ ...filtros, antesDe: pageParam }).filter(([, valor]) => valor)
      return api<PaginaDoHistorico>('GET', `/bandas/${banda!.banda.id}/historico?${new URLSearchParams(parametros)}`)
    },
    initialPageParam: '',
    getNextPageParam: (ultima) => (ultima.temMais ? String(ultima.itens.at(-1)!.id) : undefined),
    placeholderData: keepPreviousData,
    enabled: Boolean(banda?.gestor),
  })
  if (!banda?.gestor) return <Navigate to="/banda" replace />

  const [hoje, pessoas] = [diaDe(agora()), data?.pages[0].pessoas ?? []]
  const registros = data?.pages.flatMap((p) => p.itens)
  const dias = new Map<string, Registro[]>()
  for (const r of registros ?? []) {
    const dia = diaDe(agora(r.criadoEm))
    dias.set(dia, [...(dias.get(dia) ?? []), r])
  }
  const filtra = (nome: 'tela' | 'pessoa', valor: string) => setFiltros({ ...filtros, [nome]: valor === TODOS ? '' : valor })

  return (
    <>
      <Voltar para="/banda" nome={t.config.banda} />
      <Titulo texto={t.historico.titulo} descricao={t.historico.sobre} />
      <div role="search" className="mb-6 grid grid-cols-2 items-end gap-3 lg:grid-cols-3">
        <Opcoes rotulo={t.historico.tela} value={filtros.tela || TODOS} onChange={(e) => filtra('tela', e.target.value)}>
          <option value={TODOS}>{t.repertorio.todas}</option>
          {(Object.keys(t.historico.telas) as TelaDoHistorico[]).map((tela) => <option key={tela} value={tela}>{t.historico.telas[tela]}</option>)}
        </Opcoes>
        <Opcoes rotulo={t.historico.pessoa} value={filtros.pessoa || TODOS} onChange={(e) => filtra('pessoa', e.target.value)}>
          <option value={TODOS}>{t.vagas.todos}</option>
          {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </Opcoes>
        <div className="max-lg:col-span-full">
          <CampoData opcional rotulo={t.agenda.dia} aoMudar={(dia) => setFiltros({ ...filtros, dia })} />
        </div>
      </div>
      {isError && <Falha tentar={() => void refetch()} />}
      {!data && !isError && <Carregando className="" />}
      <div className="grid grid-cols-1 gap-6">
        {[...dias].map(([dia, doDia]) => (
          <section key={dia}>
            <h2 className="mb-2 pl-1 text-base !leading-snug !font-semibold !tracking-normal text-suave">{dia === hoje ? t.agenda.hoje : diaPorExtenso(dia, idioma)}</h2>
            <ul className="rounded-[28px] bg-aba px-4 sm:px-5">
              {doDia.map((r) => <Linha key={r.id} registro={r} />)}
            </ul>
          </section>
        ))}
      </div>
      {hasNextPage && (
        <button className={`${estiloBotao} mt-6`} disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>{t.vagas.mais}</button>
      )}
      {registros?.length === 0 && <Vazio Icone={History} texto={Object.values(filtros).some(Boolean) ? t.historico.nada : t.historico.vazio} />}
    </>
  )
}

function Linha({ registro: r }: { registro: Registro }) {
  const { t, idioma } = usePreferencias()
  return (
    <li className="flex items-start gap-3 border-t-2 border-fundo py-4 first:border-0 sm:gap-4">
      <Inicial nome={r.pessoa?.nome ?? '?'} foto={r.pessoa?.foto} className="size-10" />
      <div className="min-w-0 flex-1">
        <p className="break-words">
          <b>{r.pessoa?.nome ?? t.historico.contaExcluida}</b>{' '}
          {frase(r, t, idioma).map((parte, i) => (i % 2 ? <b key={i}>{parte}</b> : parte))}
        </p>
        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[15px] text-suave">
          {mudancas(r, t, idioma).map(([nome, valor]) => <li key={nome} className="line-clamp-4 min-w-0 break-words">{valor ? `${nome}: ${valor}` : nome}</li>)}
        </ul>
      </div>
      <time dateTime={r.criadoEm} className="shrink-0 text-[15px] text-suave">{hora(agora(r.criadoEm), idioma)}</time>
    </li>
  )
}
