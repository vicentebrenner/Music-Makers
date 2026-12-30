import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { ArrowRight, History, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { agora, diaDe, diaPorExtenso, hora } from '../agenda/datas'
import { api, type PaginaDoHistorico, type Registro } from '../api/cliente'
import { useBanda } from '../banda/contexto'
import { Ajuda } from '../componentes/Ajuda'
import { Carregando } from '../componentes/Carregando'
import { CampoData } from '../componentes/DataHora'
import { estiloBotao, estiloEscolha } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Foto } from '../componentes/Foto'
import { Opcoes } from '../componentes/Opcoes'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { frase, mudancas } from './texto'

const TODOS = 'TODOS'
const ATALHOS = ['1', '7', '30'] as const

export function Historico() {
  const { t, idioma } = usePreferencias()
  const { banda } = useBanda()
  const [filtros, setFiltros] = useState({ tela: '', pessoa: '', dia: '', dias: '' })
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
      <Titulo voltar={{ para: '/banda', nome: t.config.banda }} texto={t.historico.titulo} ajuda={<Ajuda texto={t.historico.sobre} />} />
      <div role="search" className="mb-8 grid gap-4">
        <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-3">
          <Opcoes rotulo={t.historico.tela} valor={filtros.tela || TODOS} aoMudar={(tela) => filtra('tela', tela)} itens={[{ valor: TODOS, nome: t.repertorio.todas }, ...Object.entries(t.historico.telas).map(([valor, nome]) => ({ valor, nome }))]} />
          <Opcoes
            rotulo={t.historico.pessoa}
            valor={filtros.pessoa || TODOS}
            aoMudar={(pessoa) => filtra('pessoa', pessoa)}
            itens={[{ valor: TODOS, nome: t.vagas.todos }, ...pessoas.map((p) => ({ valor: String(p.id), nome: p.nome, icone: <Foto foto={p.foto} className="size-7" /> }))]}
          />
          <div className="max-lg:col-span-full">
            <CampoData key={filtros.dias} opcional rotulo={t.agenda.dia} inicial={filtros.dia} aoMudar={(dia) => setFiltros({ ...filtros, dia, dias: '' })} />
          </div>
        </div>
        <div role="group" aria-label={t.caixa.periodo} className="flex flex-wrap gap-2">
          {ATALHOS.map((n, i) => (
            <button key={n} aria-pressed={filtros.dias === n} className={estiloEscolha} onClick={() => setFiltros({ ...filtros, dia: '', dias: filtros.dias === n ? '' : n })}>{t.historico.atalhos[i]}</button>
          ))}
        </div>
      </div>
      {isError && <Falha tentar={() => void refetch()} />}
      {!data && !isError && <Carregando className="" />}
      <div className="grid grid-cols-1 gap-6">
        {[...dias].map(([dia, doDia]) => (
          <section key={dia}>
            <h2 className="mb-2 pl-1 text-base !leading-snug !font-semibold !tracking-normal text-suave">{dia === hoje ? t.agenda.hoje : diaPorExtenso(dia, idioma)}</h2>
            <ul className="rounded-xl bg-aba px-4 sm:px-5">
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

const CRIOU = [Plus, 'bg-entrada text-fundo'] as const
const EXCLUIU = [Trash2, 'bg-perigo text-white'] as const
const MUDOU = [Pencil, 'bg-destaque text-destaque-tinta'] as const
const seloDe = (tipo: string) => (/CRIAD[OA]|ENVIADO|ENTROU|APROVADA/.test(tipo) ? CRIOU : /EXCLUID|REMOVIDO|SAIU|CANCELADO|RECUSAD|DESLIGADO/.test(tipo) ? EXCLUIU : MUDOU)

function Linha({ registro: r }: { registro: Registro }) {
  const { t, idioma } = usePreferencias()
  const [Icone, cor] = seloDe(r.tipo)
  return (
    <li className="flex items-start gap-4 border-t-2 border-fundo py-4 first:border-0">
      <span className="relative shrink-0">
        <Foto foto={r.pessoa?.foto} className="size-11" />
        <span className={`absolute -right-1.5 -bottom-1 grid size-6 place-items-center rounded-full ring-3 ring-aba ${cor}`}><Icone size={13} strokeWidth={3} /></span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words">
          <b>{r.pessoa?.nome ?? t.historico.contaExcluida}</b>{' '}
          {frase(r, t, idioma).map((parte, i) => (i % 2 ? <b key={i}>{parte}</b> : parte))}
        </p>
        <ul className="mt-1.5 grid gap-1 text-[15px]">
          {mudancas(r, t, idioma).map(({ nome, antes, depois }) => (
            <li key={nome} className="line-clamp-4 min-w-0 break-words">
              <span className="text-suave">{nome}{(antes || depois) && ': '}</span>
              {antes && <><del className="text-suave"><span className="sr-only">{t.historico.antes} </span>{antes}</del> <ArrowRight size={15} className="mx-0.5 inline text-suave" aria-hidden="true" /> </>}
              {depois && <b>{antes && <span className="sr-only">{t.historico.agora} </span>}{depois}</b>}
            </li>
          ))}
        </ul>
      </div>
      <time dateTime={r.criadoEm} className="shrink-0 text-[15px] text-suave">{hora(agora(r.criadoEm), idioma)}</time>
    </li>
  )
}
