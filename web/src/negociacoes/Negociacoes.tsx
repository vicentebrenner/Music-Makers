import { ChevronDown, Handshake, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { agora } from '../agenda/datas'
import { api, tenta, type Negociacao } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { reaisCurto } from '../caixa/dinheiro'
import { useEscondido } from '../caixa/useEscondido'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloEscolha, estiloLeve } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Opcoes } from '../componentes/Opcoes'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { Cartao } from './Cartao'
import { DetalheNegociacao } from './Detalhe'
import { aberta, ETAPAS, MOTIVOS, type Etapa } from './etapas'
import { FormularioNegociacao } from './FormularioNegociacao'
import { FormularioShow } from './FormularioShow'

const MOSTRA = 10
const soma = (lista: Negociacao[]) => lista.reduce((total, n) => total + (n.valor ?? 0), 0)

export function Negociacoes() {
  const { t, idioma } = usePreferencias()
  const { banda, pode } = useBanda()
  const caminho = `/negociacoes/banda/${banda!.banda.id}`
  const { dados, falhou, recarrega } = useBusca<Negociacao[]>(caminho)
  const { esconde, olho } = useEscondido()
  // No celular, uma etapa por vez
  const [aba, setAba] = useState<Etapa>('CONTATO')
  const [inteiras, setInteiras] = useState<Etapa[]>([])
  const [sobre, setSobre] = useState<Etapa>()
  const [editando, setEditando] = useState<Negociacao | 'nova'>()
  const [perdendo, setPerdendo] = useState<Negociacao>()
  const [marcando, setMarcando] = useState<Negociacao>()
  // O aviso do sininho e a reserva da agenda abrem direto no cartão
  const [busca, setBusca] = useSearchParams()
  const vendo = dados?.find((n) => String(n.id) === busca.get('negocio'))
  const abre = (n?: Negociacao) => setBusca(n ? { negocio: String(n.id) } : {}, { replace: true })

  const move = (n: Negociacao, etapa: Etapa) => {
    if (etapa === n.etapa) return
    if (etapa === 'PERDIDA') return setPerdendo(n)
    // O cartão muda de lugar na hora; se não salvar, volta
    memoria.setQueryData<Negociacao[]>([caminho], (lista) => lista?.map((outra) => (outra.id === n.id ? { ...outra, etapa, motivo: null } : outra)))
    void tenta(api('PUT', `/negociacoes/${n.id}/etapa`, { etapa })).then(() => memoria.invalidateQueries())
    setAba(etapa)
    if (etapa === 'FECHADO' && !n.eventoId && pode('agenda')) setMarcando(n)
  }

  const mes = agora().slice(0, 7)
  const abertas = dados?.filter(aberta) ?? []
  const fechadas = dados?.filter((n) => n.etapa === 'FECHADO' && n.fechouEm?.startsWith(mes)) ?? []
  const perdidas = dados?.filter((n) => n.etapa === 'PERDIDA') ?? []
  const criar = <button className={estiloBotao} onClick={() => setEditando('nova')}><Plus size={20} /> {t.negociacoes.nova}</button>
  const cartao = (n: Negociacao) => <Cartao key={n.id} negociacao={n} esconde={esconde} aoAbrir={() => abre(n)} aoMover={(etapa) => move(n, etapa)} />

  return (
    <>
      <Titulo texto={t.negociacoes.titulo}>{criar}</Titulo>
      {falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando />}
      {dados?.length === 0 && <Vazio Icone={Handshake} texto={t.negociacoes.vazio}>{criar}</Vazio>}
      {dados && dados.length > 0 && (
        <>
          <section className="mb-5 relative flex flex-wrap items-start gap-x-8 gap-y-3 rounded-xl bg-aba p-5 pr-16">
            {([[t.negociacoes.emAberto, abertas], [t.negociacoes.fechadosNoMes, fechadas]] as const).map(([nome, lista]) => (
              <div key={nome} className="min-w-0">
                <h2 className="text-[15px] !font-semibold !tracking-normal text-suave">{nome}</h2>
                <b className="block text-xl tracking-tight tabular-nums sm:text-3xl">{esconde(reaisCurto(soma(lista), idioma))}</b>
                <span className="text-[15px] text-suave">{lista.length} {lista.length === 1 ? t.negociacoes.negociacao : t.negociacoes.negociacoes}</span>
              </div>
            ))}
            <div className="absolute top-3 right-3">{olho}</div>
          </section>

          <div role="group" aria-label={t.negociacoes.etapa} className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0 xl:hidden">
            {ETAPAS.map((etapa) => (
              <button key={etapa} aria-pressed={aba === etapa} className={`${estiloEscolha} shrink-0 whitespace-nowrap`} onClick={(e) => { setAba(etapa); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }}>
                {t.negociacoes.etapas[etapa]} <span className="tabular-nums">{dados.filter((n) => n.etapa === etapa).length}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-5">
            {ETAPAS.map((etapa) => {
              const lista = dados.filter((n) => n.etapa === etapa)
              const cabem = inteiras.includes(etapa) ? lista : lista.slice(0, MOSTRA)
              return (
                <section
                  key={etapa}
                  aria-label={t.negociacoes.etapas[etapa]}
                  className={`min-w-0 rounded-xl transition-colors xl:min-h-80 xl:p-2 ${sobre === etapa ? 'xl:bg-(--t-selo)' : 'xl:bg-aba'} ${aba === etapa ? '' : 'max-xl:hidden'}`}
                  onDragOver={(e) => { e.preventDefault(); setSobre(etapa) }}
                  onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setSobre(undefined)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setSobre(undefined)
                    const solta = dados.find((n) => n.id === Number(e.dataTransfer.getData('text')))
                    if (solta) move(solta, etapa)
                  }}
                >
                  <h2 className="flex items-baseline justify-between gap-2 px-2 pt-1 pb-2.5 text-base !font-bold !tracking-normal max-xl:hidden">{t.negociacoes.etapas[etapa]} <span className="font-semibold text-suave tabular-nums">{lista.length}</span></h2>
                  <ul className="grid gap-2">{cabem.map(cartao)}</ul>
                  {!lista.length && <p className="rounded-xl px-3 py-8 text-center text-[15px] text-suave max-xl:bg-aba">{t.negociacoes.nenhuma}</p>}
                  {cabem.length < lista.length && <button className={`${estiloLeve} mt-2 w-full`} onClick={() => setInteiras([...inteiras, etapa])}>{t.negociacoes.mostrar} ({lista.length - cabem.length})</button>}
                </section>
              )
            })}
          </div>
          {perdidas.length > 0 && (
            <details className="group/perdidas mt-6">
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden"><ChevronDown size={20} className="transition-transform group-open/perdidas:rotate-180" /> {t.negociacoes.perdidas} ({perdidas.length})</summary>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{perdidas.map(cartao)}</ul>
            </details>
          )}
        </>
      )}

      {vendo && <DetalheNegociacao negociacao={vendo} aoEditar={() => setEditando(vendo)} aoMover={(etapa) => move(vendo, etapa)} aoMarcar={() => setMarcando(vendo)} aoFechar={() => abre()} />}
      {editando && <FormularioNegociacao bandaId={banda!.banda.id} negociacao={editando === 'nova' ? undefined : editando} todas={dados ?? []} aoFechar={() => setEditando(undefined)} />}
      {marcando && <FormularioShow negociacao={marcando} aoFechar={() => setMarcando(undefined)} />}
      {perdendo && (
        <Janela titulo={t.negociacoes.etapas.PERDIDA} aoFechar={() => setPerdendo(undefined)}>
          <Formulario
            botao={t.agenda.salvar}
            enviar={async ({ motivo }) => {
              await api('PUT', `/negociacoes/${perdendo.id}/etapa`, { etapa: 'PERDIDA', motivo })
              void memoria.invalidateQueries()
              setPerdendo(undefined)
            }}
          >
            <Opcoes rotulo={t.negociacoes.porque} name="motivo" itens={MOTIVOS.map((valor) => ({ valor, nome: t.negociacoes.motivos[valor] }))} />
          </Formulario>
        </Janela>
      )}
    </>
  )
}
