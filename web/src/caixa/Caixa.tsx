import { ArrowDownLeft, ArrowUpRight, Check, Download, Paperclip, Pencil, Plus, SlidersHorizontal, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { agora, chave, diaDe, diaPorExtenso, somaDias } from '../agenda/datas'
import { api, tenta, type Lancamento } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useNovo } from '../api/useNovo'
import { useBanda } from '../banda/contexto'
import { Anexos } from '../componentes/Arquivos'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { CampoData } from '../componentes/DataHora'
import { estiloBotao, estiloContorno, estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Janela } from '../componentes/Janela'
import { Liga } from '../componentes/Liga'
import { Opcoes } from '../componentes/Opcoes'
import { Palco, palcoBaixo } from '../componentes/Palco'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'
import { Categorias } from './Categorias'
import { baixaCsv, paraCampo, reais } from './dinheiro'
import { FormularioLancamento } from './FormularioLancamento'
import { Meses } from './Meses'
import { useEscondido } from './useEscondido'

type Periodo = 'mes' | 'passado' | 'ano' | 'tudo' | 'datas'

const doMes = (inicio: Date) => [chave(inicio), chave(somaDias(new Date(inicio.getFullYear(), inicio.getMonth() + 1, 1), -1))]

function limites(periodo: Periodo, hoje: string) {
  const [ano, mes] = [Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1]
  if (periodo === 'ano') return [`${ano}-01-01`, `${ano}-12-31`]
  if (periodo === 'tudo') return ['', '']
  return doMes(new Date(ano, periodo === 'passado' ? mes - 1 : mes, 1))
}

const paga = async ({ id, status }: Lancamento) => {
  await tenta(api('PUT', `/financeiro/${id}`, { status: status === 'PENDENTE' ? 'PAGO' : 'PENDENTE' }))
  void memoria.invalidateQueries()
}

export function Caixa() {
  const { t, idioma } = usePreferencias()
  const { banda } = useBanda()
  const [hoje] = useState(() => diaDe(agora()))
  const { escondido, esconde, olho } = useEscondido()
  // Do início, o que está atrasado pode ser de qualquer mês
  const comeco = useSearchParams()[0].has('pendentes') ? 'tudo' : 'mes'
  const [periodo, setPeriodo] = useState<Periodo>(comeco)
  const [[de, ate], setDatas] = useState(() => limites(comeco, hoje))
  const [categoria, setCategoria] = useState('todas')
  const [soPendentes, setSoPendentes] = useState(comeco === 'tudo')
  const [filtrando, setFiltrando] = useState(false)
  const [editando, setEditando] = useState<Lancamento | 'novo'>()
  const [excluindo, setExcluindo] = useState<Lancamento>()
  const [novo, fechaNovo] = useNovo()
  const filtro = new URLSearchParams({ ...(de && { de }), ...(ate && { ate }) })
  const { dados, falhou, recarrega } = useBusca<Lancamento[]>(banda ? `/financeiro/banda/${banda.banda.id}?${filtro}` : null)

  const categorias = [...new Set(dados?.map((l) => l.categoria))].sort((a, b) => a.localeCompare(b))
  // A categoria escolhida pode não existir no período novo
  const escolhida = categorias.includes(categoria) ? categoria : 'todas'
  const lista = dados?.filter((l) => (escolhida === 'todas' || l.categoria === escolhida) && (!soPendentes || l.status === 'PENDENTE'))
  const pendentes = dados?.filter((l) => l.status === 'PENDENTE') ?? []
  // O resumo é do período inteiro: filtrar a lista não muda o saldo
  const soma = (tipo: string, pendente: boolean) => (dados ?? []).reduce((total, l) => (l.tipo === tipo && (l.status === 'PENDENTE') === pendente ? total + l.valor : total), 0)
  const [entrou, saiu] = [soma('RECEITA', false), soma('DESPESA', false)]
  const dias = new Map<string, Lancamento[]>()
  for (const l of lista ?? []) dias.set(l.dataTransacao, [...(dias.get(l.dataTransacao) ?? []), l])
  const temGastos = new Set(dados?.filter((l) => l.tipo === 'DESPESA' && l.status === 'PAGO').map((l) => l.categoria)).size > 1
  const filtros = Number(escolhida !== 'todas') + Number(soPendentes)

  const lancar = <button className={`${estiloBotao} !px-5`} onClick={() => setEditando('novo')}><Plus size={20} /> {t.caixa.lancar}</button>
  const nomeDo = (l: Lancamento) => l.descricao || l.categoria

  const numeros = [
    [t.painel.entrou, entrou, TrendingUp, 'text-entrada'],
    [t.caixa.saiu, saiu, TrendingDown, 'text-erro-tinta'],
    [t.caixa.aReceber, soma('RECEITA', true), ArrowDownLeft, ''],
    [t.caixa.aPagar, soma('DESPESA', true), ArrowUpRight, ''],
  ] as const

  const campoPeriodo = (
    <Opcoes
      rotulo={t.caixa.periodo}
      valor={periodo}
      aoMudar={(outro) => {
        setPeriodo(outro as Periodo)
        if (outro !== 'datas') setDatas(limites(outro as Periodo, hoje))
      }}
      itens={Object.entries(t.caixa.periodos).map(([valor, nome]) => ({ valor, nome }))}
    />
  )
  const campoCategoria = <Opcoes rotulo={t.caixa.categoria} valor={escolhida} aoMudar={setCategoria} itens={[{ valor: 'todas', nome: t.repertorio.todas }, ...categorias.map((c) => ({ valor: c, nome: c }))]} />
  const campoDatas = periodo === 'datas' && (
    <div className="col-span-full grid grid-cols-2 gap-3">
      <CampoData opcional rotulo={t.caixa.de} inicial={de} aoMudar={(dia) => setDatas([dia, ate])} />
      <CampoData opcional rotulo={t.agenda.ate} inicial={ate} min={de} aoMudar={(dia) => setDatas([de, dia])} />
    </div>
  )

  return (
    <>
      <Titulo texto={t.caixa.titulo}>
        <div className="flex gap-1.5 max-sm:w-full max-sm:*:last:flex-1 max-sm:*:last:justify-center">
          <button
            className={`${estiloContorno} order-last !px-4 disabled:opacity-50 sm:order-none`}
            title={t.caixa.baixar}
            disabled={!lista?.length}
            onClick={() =>
              baixaCsv(`${t.caixa.menu.toLowerCase()}${de && `-${de}`}.csv`, t.caixa.colunas, lista!.map((l) => [
                l.dataTransacao, t.caixa.tipos[l.tipo], l.descricao ?? '', l.categoria, paraCampo(l.valor, idioma), situacaoDe(l, t), l.evento ? (l.evento.titulo ?? t.agenda.tipos[l.evento.tipo]) : '',
              ]), idioma)
            }
          >
            <Download size={18} className="shrink-0" /> <span className="max-sm:sr-only">{t.caixa.baixar}</span>
          </button>
          {lancar}
        </div>
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}

      <section aria-label={t.caixa.resumo} className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-full"><Palco foto={banda?.banda.foto} estilo={banda?.banda.generoMusical} className={palcoBaixo}>
          <h2 className="flex items-center gap-1 text-base !leading-snug !font-semibold !tracking-normal">{t.caixa.saldo} {olho}</h2>
          <strong className="mt-2 block text-[clamp(1.75rem,6vw,3.5rem)] leading-none font-extrabold tracking-tight">{esconde(reais(entrou - saiu, idioma))}</strong>
        </Palco></div>
        {numeros.map(([nome, valor, Icone, cor]) => (
          <div key={nome} className="min-w-0 rounded-xl bg-aba p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-[15px] !leading-snug !font-semibold !tracking-normal text-suave"><Icone size={17} className="shrink-0" /> {nome}</h2>
            <strong className={`mt-2 block font-extrabold tracking-tight whitespace-nowrap lg:text-[clamp(1rem,1.6vw,1.375rem)] ${valor < 1e6 ? 'text-[clamp(0.85rem,4.4vw,1.375rem)]' : 'text-[clamp(0.75rem,4vw,1.375rem)]'} ${cor}`}>{esconde(reais(valor, idioma))}</strong>
          </div>
        ))}
      </section>

      {pendentes.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-2xl">{t.caixa.aAcertar}</h2>
          <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {pendentes.map((l) => (
              <li key={l.id} className="surge flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-aba p-4">
                <div className="min-w-0 flex-1 basis-32">
                  <b className="block break-words">{nomeDo(l)}</b>
                  <span className="text-[15px] text-suave">{l.tipo === 'RECEITA' ? t.caixa.aReceber : t.caixa.aPagar}</span>
                </div>
                <strong className="font-extrabold tracking-tight whitespace-nowrap">{reais(l.valor, idioma)}</strong>
                <button className={`${estiloLeve} bg-fundo`} aria-label={`${l.tipo === 'RECEITA' ? t.caixa.recebi : t.caixa.paguei}: ${nomeDo(l)}`} onClick={() => void paga(l)}><Check size={18} /> {l.tipo === 'RECEITA' ? t.caixa.recebi : t.caixa.paguei}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-12">
        <div className="mb-4 flex min-h-11 items-center justify-between gap-3">
          <h2 className="text-2xl">{t.caixa.lancamentos}</h2>
          <button className={`${estiloLeve} bg-aba lg:hidden`} onClick={() => setFiltrando(true)}><SlidersHorizontal size={18} /> {t.vagas.filtros}{filtros > 0 && ` (${filtros})`}</button>
        </div>
        <div className="mb-5 grid grid-cols-[1fr_1fr_auto] items-end gap-3 max-lg:hidden">
          {campoPeriodo}
          {campoCategoria}
          <button aria-pressed={soPendentes} className="min-h-13 rounded-lg bg-aba px-5 font-bold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta" onClick={() => setSoPendentes(!soPendentes)}>{t.caixa.soPendentes}</button>
          {campoDatas}
        </div>
        <p className="mb-4 text-[15px] text-suave lg:hidden">{t.caixa.periodos[periodo]}{escolhida !== 'todas' && ` · ${escolhida}`}</p>
        {!dados && !falhou && <Carregando className="" />}
        <div className="grid grid-cols-1 gap-6">
          {[...dias].map(([dia, doDia]) => (
            <section key={dia}>
              <h3 className="mb-2 pl-1 font-semibold text-suave">{diaPorExtenso(dia, idioma)}{!dia.startsWith(hoje.slice(0, 4)) && `, ${dia.slice(0, 4)}`}</h3>
              <ul className="rounded-xl bg-aba px-4 sm:px-5">
                {doDia.map((l) => (
                  <li key={l.id} className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3.5 border-t-2 border-fundo py-3 first:border-0 lg:grid-cols-[auto_1fr_auto_8.5rem_auto]">
                    <span className={`grid size-10 place-items-center rounded-full ${l.tipo === 'RECEITA' ? 'bg-entrada text-fundo' : 'bg-erro text-erro-tinta'}`}>
                      {l.tipo === 'RECEITA' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                    </span>
                    <div className="min-w-0">
                      {/* No celular a linha inteira abre a edição */}
                      <button className="line-clamp-2 text-left font-bold break-words after:absolute after:inset-0 lg:after:hidden" aria-label={`${t.agenda.editar}: ${nomeDo(l)}`} onClick={() => setEditando(l)}>{nomeDo(l)}</button>
                      <span className="block text-[15px] break-words text-suave">
                        {l.descricao && l.categoria}
                        {l.descricao && l.evento && ' · '}
                        {l.evento && <Link className="relative z-1 underline" to={`/agenda/${l.evento.id}`}>{l.evento.titulo ?? t.agenda.tipos[l.evento.tipo]}</Link>}
                        {l.arquivos.length > 0 && <Paperclip size={15} className="ml-1.5 inline lg:hidden" aria-label={t.arquivos.comprovante} />}
                      </span>
                    </div>
                    <div className="text-right lg:contents">
                      <strong className={`block font-extrabold tracking-tight whitespace-nowrap lg:order-2 lg:text-right ${l.tipo === 'RECEITA' ? 'text-entrada' : 'text-erro-tinta'}`}>
                        {l.tipo === 'RECEITA' ? '+' : '−'} {reais(l.valor, idioma)}
                      </strong>
                      <span className="relative z-1 mt-1.5 inline-block lg:order-1 lg:mt-0"><Situacao lancamento={l} /></span>
                    </div>
                    <div className="-mr-2 flex items-center justify-end max-lg:hidden lg:order-3">
                      <Anexos arquivos={l.arquivos} dono={l.id} alvo={nomeDo(l)} comprovante />
                      <BotaoIcone nome={t.agenda.editar} alvo={nomeDo(l)} Icone={Pencil} aoClicar={() => setEditando(l)} />
                      <BotaoIcone nome={t.agenda.excluir} alvo={nomeDo(l)} Icone={Trash2} aoClicar={() => setExcluindo(l)} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {lista?.length === 0 && <Vazio Icone={Wallet} texto={dados?.length ? t.caixa.vazio : t.caixa.semNada}>{!dados?.length && lancar}</Vazio>}
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
        {banda && (
          <Meses
            bandaId={banda.banda.id}
            hoje={hoje}
            escondido={escondido}
            escolhido={de.endsWith('-01') && ate === doMes(new Date(`${de}T12:00`))[1] ? de.slice(0, 7) : undefined}
            aoEscolher={(mes) => {
              setPeriodo(mes === hoje.slice(0, 7) ? 'mes' : 'datas')
              setDatas(doMes(new Date(`${mes}-01T12:00`)))
            }}
          />
        )}
        {temGastos && <Categorias lancamentos={dados!} />}
      </div>

      {filtrando && (
        <Janela titulo={t.vagas.filtros} aoFechar={() => setFiltrando(false)}>
          <div className="grid gap-4">
            {campoPeriodo}
            {campoDatas}
            {campoCategoria}
            <Liga rotulo={t.caixa.soPendentes} ligado={soPendentes} aoMudar={setSoPendentes} />
            <button className={`${estiloBotao} justify-center`} onClick={() => setFiltrando(false)}>{t.show.pronto}</button>
          </div>
        </Janela>
      )}
      {(editando || novo) && banda && (
        <FormularioLancamento
          bandaId={banda.banda.id}
          // O comprovante enviado com a janela aberta precisa aparecer nela
          lancamento={editando === 'novo' ? undefined : (dados?.find((l) => l.id === editando?.id) ?? editando)}
          aoExcluir={(l) => {
            setEditando(undefined)
            setExcluindo(l)
          }}
          aoFechar={() => {
            setEditando(undefined)
            if (novo) fechaNovo()
          }}
        />
      )}
      {excluindo && (
        <Excluir
          nome={t.caixa.excluir}
          texto={`${nomeDo(excluindo)}, ${reais(excluindo.valor, idioma)}. ${t.caixa.excluirTexto}`}
          caminho={`/financeiro/${excluindo.id}`}
          aoFechar={() => setExcluindo(undefined)}
        />
      )}
    </>
  )
}

const situacaoDe = ({ tipo, status }: Lancamento, t: Textos) => (tipo === 'RECEITA' && status === 'PAGO' ? t.caixa.recebido : t.caixa.situacoes[status])

function Situacao({ lancamento }: { lancamento: Lancamento }) {
  const { t } = usePreferencias()
  const pendente = lancamento.status === 'PENDENTE'
  return (
    <button
      className={`min-h-9 rounded-lg px-3.5 text-[15px] font-bold whitespace-nowrap transition-colors ${pendente ? 'bg-(--t-selo) text-(--t-selo-tinta)' : 'bg-fundo'}`}
      title={pendente ? t.caixa.marcarPago : t.caixa.marcarPendente}
      onClick={() => void paga(lancamento)}
    >
      {pendente ? (lancamento.tipo === 'RECEITA' ? t.caixa.aReceber : t.caixa.aPagar) : situacaoDe(lancamento, t)}
    </button>
  )
}
